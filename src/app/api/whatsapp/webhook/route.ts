import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { and, eq, gt, isNull } from "drizzle-orm";
import { db } from "@/db";
import { profiles, whatsappWebhookEvents, whatsappVoiceSubmissions } from "@/db/schema";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type WhatsAppMessage = { id?: string; from?: string; type?: string; text?: { body?: string }; audio?: { id?: string; mime_type?: string } };
type WebhookBody = { entry?: { changes?: { value?: { messages?: WhatsAppMessage[] } }[] }[] };

export async function GET(req: NextRequest) {
  const mode = req.nextUrl.searchParams.get("hub.mode");
  const token = req.nextUrl.searchParams.get("hub.verify_token");
  const challenge = req.nextUrl.searchParams.get("hub.challenge");
  if (mode === "subscribe" && token && process.env.WHATSAPP_VERIFY_TOKEN && token === process.env.WHATSAPP_VERIFY_TOKEN && challenge) {
    return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return NextResponse.json({ error: "Webhook verification failed" }, { status: 403 });
}

function validSignature(raw: string, signature: string | null) {
  const secret = process.env.META_APP_SECRET;
  if (!secret || !signature?.startsWith("sha256=")) return false;
  const expected = Buffer.from("sha256=" + createHmac("sha256", secret).update(raw).digest("hex"));
  const actual = Buffer.from(signature);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

async function sendText(to: string, body: string) {
  const token = process.env.WHATSAPP_ACCESS_TOKEN!;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID!;
  const version = process.env.WHATSAPP_GRAPH_VERSION || "v23.0";
  const res = await fetch(`https://graph.facebook.com/${version}/${phoneId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to, type: "text", text: { preview_url: false, body } }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) { console.error("WhatsApp send failed", res.status, (await res.text()).slice(0, 500)); return false; }
  return true;
}

async function transcribeAudio(mediaId: string) {
  const token = process.env.WHATSAPP_ACCESS_TOKEN!;
  const version = process.env.WHATSAPP_GRAPH_VERSION || "v23.0";
  const meta = await fetch(`https://graph.facebook.com/${version}/${mediaId}`, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(20000) });
  if (!meta.ok) throw new Error("Could not resolve WhatsApp audio media");
  const info = await meta.json() as { url?: string; mime_type?: string; file_size?: number };
  if (!info.url || (info.file_size ?? 0) > 15 * 1024 * 1024) throw new Error("Audio media is missing or too large");
  const audio = await fetch(info.url, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(30000) });
  if (!audio.ok) throw new Error("Could not download WhatsApp audio");
  const blob = await audio.blob();
  const form = new FormData();
  form.append("file", new File([blob], "voice-note.ogg", { type: info.mime_type || "audio/ogg" }));
  form.append("model", process.env.OPENAI_TRANSCRIPTION_MODEL || "gpt-4o-mini-transcribe");
  form.append("language", "es");
  const result = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST", headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` }, body: form,
    signal: AbortSignal.timeout(60000),
  });
  if (!result.ok) throw new Error("Audio transcription failed");
  const data = await result.json() as { text?: string };
  return (data.text || "").slice(0, 4000);
}

async function coach(text: string) {
  const response = await fetch(`${(process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, "")}/chat/completions`, {
    method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.AI_API_KEY || process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({ model: process.env.AI_MODEL || "gpt-4o-mini", temperature: 0.2, response_format: { type: "json_object" }, messages: [
      { role: "system", content: 'You are a Spanish coach for Arabic-speaking learners. Analyze the transcribed Spanish voice note. Return JSON: {"corrected":"correct Spanish","feedback":"short Egyptian Arabic explanation","grammar":"grammar notes in Arabic","vocabulary":"better vocabulary suggestions in Arabic","score":0-100}. Important: this is a transcript, so do not claim to measure pronunciation or accent from text. Explain that pronunciation needs audio-specific scoring if asked.' },
      { role: "user", content: text },
    ] }),
    signal: AbortSignal.timeout(45000),
  });
  if (!response.ok) throw new Error("AI coaching failed");
  const data = await response.json() as { choices?: { message?: { content?: string } }[] };
  return JSON.parse(data.choices?.[0]?.message?.content || "{}") as { corrected?: string; feedback?: string; grammar?: string; vocabulary?: string; score?: number };
}

export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!validSignature(raw, req.headers.get("x-hub-signature-256"))) return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  if (!process.env.WHATSAPP_ACCESS_TOKEN || !process.env.WHATSAPP_PHONE_NUMBER_ID || !process.env.OPENAI_API_KEY) return NextResponse.json({ error: "WhatsApp integration is not configured" }, { status: 503 });
  let payload: WebhookBody;
  try { payload = JSON.parse(raw) as WebhookBody; } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const messages = payload.entry?.flatMap(e => e.changes?.flatMap(c => c.value?.messages || []) || []) || [];
  for (const message of messages) {
    const id = message.id;
    const sender = (message.from || "").replace(/\D/g, "");
    if (!id || !sender) continue;
    try {
      const inserted = await db.insert(whatsappWebhookEvents).values({ messageId: id }).onConflictDoNothing().returning({ messageId: whatsappWebhookEvents.messageId });
      if (!inserted.length) continue;
      const [linked] = await db.select().from(profiles).where(and(eq(profiles.whatsappPhone, sender), isNull(profiles.whatsappLinkCode))).limit(1);
      if (!linked) {
        const code = message.type === "text" ? (message.text?.body || "").trim() : "";
        const [pending] = code ? await db.select().from(profiles).where(and(eq(profiles.whatsappLinkCode, code), gt(profiles.whatsappLinkExpiresAt, new Date()))).limit(1) : [];
        if (pending) {
          const confirmed = await sendText(sender, "تم ربط حسابك في Hola Spanish بنجاح! هنبعتلك تدريباتك هنا. ¡Vamos!");
          if (!confirmed) continue;
          await db.update(profiles).set({ whatsappPhone: sender, whatsappLinkCode: null, whatsappLinkExpiresAt: null, whatsappConnectedAt: new Date(), whatsappLastInboundAt: new Date() }).where(eq(profiles.id, pending.id));
          await db.update(whatsappWebhookEvents).set({ profileId: pending.id }).where(eq(whatsappWebhookEvents.messageId, id));
        } else await sendText(sender, "لربط رقمك، افتحي Hola Spanish > مدرب WhatsApp واضغطي إنشاء كود الربط، ثم ابعتي الكود هنا.");
        continue;
      }
      await db.update(profiles).set({ whatsappLastInboundAt: new Date() }).where(eq(profiles.id, linked.id));
      await db.update(whatsappWebhookEvents).set({ profileId: linked.id }).where(eq(whatsappWebhookEvents.messageId, id));
      if (message.type === "audio" && message.audio?.id) {
        const transcript = await transcribeAudio(message.audio.id);
        if (!transcript) { await sendText(sender, "مش قادرة أسمع كلام واضح في التسجيل. جربي تبعتيه تاني."); continue; }
        const result = await coach(transcript);
        const score = Math.max(0, Math.min(100, Math.round(result.score || 0)));
        await db.insert(whatsappVoiceSubmissions).values({
          profileId: linked.id, messageId: id, transcript,
          corrected: result.corrected || transcript,
          feedback: result.feedback || "", grammar: result.grammar || "",
          vocabulary: result.vocabulary || "", score,
        }).onConflictDoNothing();
        const reply = `سمعتك بتقولي: “${transcript}”\n\nالتصحيح: ${result.corrected || transcript}\n\nالشرح: ${result.feedback || "شغل كويس!"}\n\nالقواعد: ${result.grammar || "مفيش ملاحظة إضافية."}\n\nمفردات أفضل: ${result.vocabulary || "استمري في التدريب."}\n\nتقييم اللغة من النص: ${score}/100. ملاحظة: التقييم ده للنص والقواعد والمفردات، مش قياس دقيق للنطق.`;
        await sendText(sender, reply);
      } else if (message.type === "text") {
        await sendText(sender, "وصلت رسالتك! ابعتي Voice Note بالإسباني عشان أراجع الجملة والقواعد والمفردات.");
      }
    } catch (error) { console.error("WhatsApp webhook message error", error); }
  }
  return NextResponse.json({ received: true });
}

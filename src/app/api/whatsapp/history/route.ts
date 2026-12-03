import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { auth } from "@/lib/auth/server";
import { db } from "@/db";
import { whatsappVoiceSubmissions } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { data: session } = await auth.getSession();
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const items = await db.select({
      id: whatsappVoiceSubmissions.id,
      transcript: whatsappVoiceSubmissions.transcript,
      corrected: whatsappVoiceSubmissions.corrected,
      feedback: whatsappVoiceSubmissions.feedback,
      grammar: whatsappVoiceSubmissions.grammar,
      vocabulary: whatsappVoiceSubmissions.vocabulary,
      score: whatsappVoiceSubmissions.score,
      createdAt: whatsappVoiceSubmissions.createdAt,
    }).from(whatsappVoiceSubmissions)
      .where(eq(whatsappVoiceSubmissions.profileId, session.user.id))
      .orderBy(desc(whatsappVoiceSubmissions.createdAt)).limit(10);
    return NextResponse.json({ items });
  } catch (error) {
    console.error("WhatsApp history error", error);
    return NextResponse.json({ error: "تعذر تحميل سجل التدريبات" }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth/server";
import { db } from "@/db";
import { profiles } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { data: session } = await auth.getSession();
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const [profile] = await db.select({
      phone: profiles.whatsappPhone,
      connectedAt: profiles.whatsappConnectedAt,
      lastInboundAt: profiles.whatsappLastInboundAt,
    }).from(profiles).where(eq(profiles.id, session.user.id)).limit(1);
    const configured = Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_VERIFY_TOKEN && process.env.META_APP_SECRET && process.env.OPENAI_API_KEY);
    return NextResponse.json({
      configured,
      linked: Boolean(profile?.phone),
      phone: profile?.phone ?? null,
      connectedAt: profile?.connectedAt?.toISOString() ?? null,
      lastInboundAt: profile?.lastInboundAt?.toISOString() ?? null,
      status: !configured ? "not_configured" : profile?.phone ? "linked_waiting_for_message" : "ready_to_link",
      requiredVariables: ["WHATSAPP_ACCESS_TOKEN", "WHATSAPP_PHONE_NUMBER_ID", "WHATSAPP_VERIFY_TOKEN", "META_APP_SECRET", "OPENAI_API_KEY"],
    });
  } catch (error) {
    console.error("WhatsApp status error", error);
    return NextResponse.json({ error: "تعذر قراءة حالة WhatsApp" }, { status: 500 });
  }
}

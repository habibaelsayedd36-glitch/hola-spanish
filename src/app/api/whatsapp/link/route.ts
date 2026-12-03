import { NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth/server";
import { db } from "@/db";
import { profiles } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const { data: session } = await auth.getSession();
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (!process.env.WHATSAPP_ACCESS_TOKEN || !process.env.WHATSAPP_PHONE_NUMBER_ID || !process.env.WHATSAPP_VERIFY_TOKEN || !process.env.META_APP_SECRET) {
      return NextResponse.json({ error: "إعدادات WhatsApp Business Cloud API ناقصة على Vercel." }, { status: 503 });
    }
    const code = String(randomInt(100000, 1000000));
    const expires = new Date(Date.now() + 15 * 60 * 1000);
    await db.update(profiles).set({ whatsappLinkCode: code, whatsappLinkExpiresAt: expires }).where(eq(profiles.id, session.user.id));
    return NextResponse.json({ code, expiresAt: expires.toISOString(), message: "ابعتي الكود ده في رسالة WhatsApp لرقم النشاط التجاري المرتبط بالتطبيق. الربط لن يكتمل إلا بعد وصول الرسالة." });
  } catch (error) {
    console.error("WhatsApp link error", error);
    return NextResponse.json({ error: "تعذر إنشاء كود الربط" }, { status: 500 });
  }
}

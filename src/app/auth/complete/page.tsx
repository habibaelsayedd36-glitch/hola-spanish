import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";

export const dynamic = "force-dynamic";

export default async function AuthCompletePage() {
  let sessionFound = false;
  let errorMessage = "";

  try {
    const result = await auth.getSession();
    sessionFound = Boolean(result.data?.session?.user?.id);
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : "Unknown session lookup error";
    console.error("OAuth completion session check failed:", error);
  }

  if (sessionFound) redirect("/");

  return (
    <main dir="rtl" className="flex min-h-screen items-center justify-center bg-paper px-4 py-10 text-ink">
      <section className="w-full max-w-md rounded-3xl border border-sand bg-surface p-7 text-center shadow-sm">
        <div className="text-5xl">🇪🇸</div>
        <h1 className="mt-4 text-2xl font-extrabold">لم يكتمل تسجيل الدخول</h1>
        <p className="mt-3 text-sm text-muted">رجعنا من Google، لكن التطبيق لم يجد جلسة دخول صالحة على السيرفر.</p>
        <p className="mt-3 rounded-xl bg-coral-soft p-3 text-xs text-coral-ink" dir="ltr">SESSION_NOT_FOUND</p>
        {errorMessage ? <p className="mt-3 break-words text-xs text-muted" dir="ltr">{errorMessage}</p> : null}
        <Link href="/auth/sign-in" className="mt-5 inline-block rounded-2xl bg-brand px-5 py-3 font-bold text-white">العودة لتسجيل الدخول</Link>
      </section>
    </main>
  );
}

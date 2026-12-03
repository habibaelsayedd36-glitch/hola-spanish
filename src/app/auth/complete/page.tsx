"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

export default function AuthCompletePage() {
  const router = useRouter();
  const [status, setStatus] = useState<"checking" | "missing" | "error">("checking");
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function checkSession() {
      try {
        const result = await authClient.getSession();
        if (!active) return;

        if (result.data?.user?.id) {
          router.replace("/");
          router.refresh();
          return;
        }

        setStatus("missing");
        if (result.error) setErrorMessage(result.error.message || "Session lookup failed");
      } catch (error) {
        if (!active) return;
        setStatus("error");
        setErrorMessage(error instanceof Error ? error.message : "Unknown session lookup error");
      }
    }

    void checkSession();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <main dir="rtl" className="flex min-h-screen items-center justify-center bg-paper px-4 py-10 text-ink">
      <section className="w-full max-w-md rounded-3xl border border-sand bg-surface p-7 text-center shadow-sm">
        <div className="text-5xl">🇪🇸</div>
        {status === "checking" ? (
          <>
            <h1 className="mt-4 text-2xl font-extrabold">بنأكد تسجيل دخولك...</h1>
            <p className="mt-3 text-sm text-muted">لحظة واحدة، بنراجع جلسة حسابك.</p>
          </>
        ) : (
          <>
            <h1 className="mt-4 text-2xl font-extrabold">لم يكتمل تسجيل الدخول</h1>
            <p className="mt-3 text-sm text-muted">رجعنا من Google، لكن المتصفح لم يجد جلسة دخول صالحة.</p>
            <p className="mt-3 rounded-xl bg-coral-soft p-3 text-xs text-coral-ink" dir="ltr">
              {status === "error" ? "SESSION_CHECK_ERROR" : "SESSION_NOT_FOUND"}
            </p>
            {errorMessage ? <p className="mt-3 break-words text-xs text-muted" dir="ltr">{errorMessage}</p> : null}
            <Link href="/auth/sign-in" className="mt-5 inline-block rounded-2xl bg-brand px-5 py-3 font-bold text-white">
              العودة لتسجيل الدخول
            </Link>
          </>
        )}
      </section>
    </main>
  );
}

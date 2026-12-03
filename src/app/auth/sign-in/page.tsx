"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await authClient.signIn.email({ email, password });
      if (result.error) throw new Error(result.error.message || "تعذّر تسجيل الدخول");
      router.replace("/");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "حدث خطأ أثناء تسجيل الدخول");
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setBusy(true);
    setError("");
    try {
      const result = await authClient.signIn.social({ provider: "google", callbackURL: "/auth/complete" });
      if (result.error) throw new Error(result.error.message || "تعذّر تسجيل الدخول باستخدام Google");
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر تسجيل الدخول باستخدام Google");
      setBusy(false);
    }
  }

  return (
    <main dir="rtl" className="flex min-h-screen items-center justify-center bg-paper px-4 py-10 text-ink">
      <section className="w-full max-w-md rounded-3xl border border-sand bg-surface p-7 shadow-sm">
        <div className="mb-6 text-center">
          <div className="text-5xl">🇪🇸</div>
          <h1 className="mt-3 text-3xl font-extrabold">أهلاً بعودتك!</h1>
          <p className="mt-2 text-sm text-muted">سجّل دخولك لمتابعة تعلّم الإسبانية</p>
        </div>
        <button type="button" onClick={() => void google()} disabled={busy} className="w-full rounded-2xl border-2 border-sand px-4 py-3 font-bold disabled:opacity-60">المتابعة باستخدام Google</button>
        <div className="my-5 flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-sand" />أو بالبريد الإلكتروني<span className="h-px flex-1 bg-sand" /></div>
        <form onSubmit={submit} className="space-y-3">
          <label className="block text-sm font-bold">البريد الإلكتروني<input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className="mt-1 w-full rounded-xl border-2 border-sand bg-surface px-3 py-3 outline-none focus:border-brand" /></label>
          <label className="block text-sm font-bold">كلمة المرور<input type="password" required autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} className="mt-1 w-full rounded-xl border-2 border-sand bg-surface px-3 py-3 outline-none focus:border-brand" /></label>
          {error ? <p role="alert" className="rounded-xl bg-coral-soft p-3 text-sm text-coral-ink">{error}</p> : null}
          <button disabled={busy} className="w-full rounded-2xl bg-brand px-4 py-3 font-extrabold text-white disabled:opacity-60">{busy ? "جارٍ الدخول..." : "تسجيل الدخول"}</button>
        </form>
        <p className="mt-5 text-center text-sm text-muted">ليس لديك حساب؟ <Link className="font-extrabold text-brand underline" href="/auth/sign-up">إنشاء حساب جديد</Link></p>
      </section>
    </main>
  );
}

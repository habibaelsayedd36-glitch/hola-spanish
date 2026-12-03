"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

export default function SignUpPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await authClient.signUp.email({ name, email, password });
      if (result.error) throw new Error(result.error.message || "تعذّر إنشاء الحساب");
      router.replace("/");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "حدث خطأ أثناء إنشاء الحساب");
    } finally {
      setBusy(false);
    }
  }

  async function google() {
    setBusy(true);
    setError("");
    try {
      const result = await authClient.signIn.social({ provider: "google", callbackURL: "/" });
      if (result.error) throw new Error(result.error.message || "تعذّر التسجيل باستخدام Google");
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذّر التسجيل باستخدام Google");
      setBusy(false);
    }
  }

  return (
    <main dir="rtl" className="flex min-h-screen items-center justify-center bg-paper px-4 py-10 text-ink">
      <section className="w-full max-w-md rounded-3xl border border-sand bg-surface p-7 shadow-sm">
        <div className="mb-6 text-center">
          <div className="text-5xl">🇪🇸</div>
          <h1 className="mt-3 text-3xl font-extrabold">انضم لهولا!</h1>
          <p className="mt-2 text-sm text-muted">أنشئ حسابك واحفظ تقدمك في تعلّم الإسبانية</p>
        </div>
        <button type="button" onClick={() => void google()} disabled={busy} className="w-full rounded-2xl border-2 border-sand px-4 py-3 font-bold disabled:opacity-60">إنشاء حساب باستخدام Google</button>
        <div className="my-5 flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-sand" />أو بالبريد الإلكتروني<span className="h-px flex-1 bg-sand" /></div>
        <form onSubmit={submit} className="space-y-3">
          <label className="block text-sm font-bold">الاسم<input required maxLength={80} value={name} onChange={e => setName(e.target.value)} className="mt-1 w-full rounded-xl border-2 border-sand bg-surface px-3 py-3 outline-none focus:border-brand" /></label>
          <label className="block text-sm font-bold">البريد الإلكتروني<input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} className="mt-1 w-full rounded-xl border-2 border-sand bg-surface px-3 py-3 outline-none focus:border-brand" /></label>
          <label className="block text-sm font-bold">كلمة المرور<input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} className="mt-1 w-full rounded-xl border-2 border-sand bg-surface px-3 py-3 outline-none focus:border-brand" /></label>
          {error ? <p role="alert" className="rounded-xl bg-coral-soft p-3 text-sm text-coral-ink">{error}</p> : null}
          <button disabled={busy} className="w-full rounded-2xl bg-brand px-4 py-3 font-extrabold text-white disabled:opacity-60">{busy ? "جارٍ إنشاء الحساب..." : "إنشاء حساب"}</button>
        </form>
        <p className="mt-5 text-center text-sm text-muted">لديك حساب بالفعل؟ <Link className="font-extrabold text-brand underline" href="/auth/sign-in">تسجيل الدخول</Link></p>
      </section>
    </main>
  );
}

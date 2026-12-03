"use client";

import { useParams } from "next/navigation";
import { useState } from "react";
import { authClient } from "@/lib/auth/client";

export default function AuthPage() {
  const params = useParams<{ path: string }>();
  const view = params.path;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const result = view === "sign-up"
        ? await authClient.signUp.email({ email, password, name })
        : view === "forgot-password"
          ? await authClient.requestPasswordReset({ email, redirectTo: "/auth/reset-password" })
          : await authClient.signIn.email({ email, password });
      if (result.error) throw new Error(result.error.message || "تعذّر إتمام العملية");
      if (view === "forgot-password") setError("لو الإيميل مسجل، هيوصلك رابط استعادة كلمة المرور.");
      else window.location.href = "/";
    } catch (err) { setError(err instanceof Error ? err.message : "حصل خطأ، حاولي تاني."); }
    finally { setBusy(false); }
  }

  async function google() {
    setError(""); setBusy(true);
    try {
      const result = await authClient.signIn.social({ provider: "google", callbackURL: "/" });
      if (result.error) throw new Error(result.error.message || "تعذّر الدخول بجوجل");
    } catch (err) { setError(err instanceof Error ? err.message : "تعذّر الدخول بجوجل"); setBusy(false); }
  }

  const signup = view === "sign-up";
  const forgot = view === "forgot-password";
  return <main dir="rtl" className="flex min-h-dvh items-center justify-center bg-paper px-4 py-10">
    <section className="w-full max-w-md rounded-3xl border-2 border-sand bg-surface p-7 shadow-xl">
      <div className="mb-2 text-center text-4xl">🦜</div>
      <h1 className="text-center text-3xl font-extrabold text-brand">هولا</h1>
      <p className="mb-7 mt-2 text-center font-bold text-muted">{signup ? "اعملي حساب وابدئي رحلتك في الإسباني" : forgot ? "استعادة كلمة المرور" : "سجّلي دخولك وكمّلي تعلّم الإسباني"}</p>
      {!forgot && <button onClick={google} disabled={busy} className="mb-4 w-full rounded-2xl border-2 border-sand px-4 py-3 font-extrabold hover:bg-paper disabled:opacity-50">متابعة باستخدام Google</button>}
      {!forgot && <div className="mb-4 flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-sand"/><span>أو باستخدام الإيميل</span><span className="h-px flex-1 bg-sand"/></div>}
      <form onSubmit={submit} className="space-y-3">
        {signup && <input required value={name} onChange={e=>setName(e.target.value)} placeholder="الاسم" className="w-full rounded-xl border-2 border-sand bg-paper px-4 py-3"/>}
        <input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="البريد الإلكتروني" className="w-full rounded-xl border-2 border-sand bg-paper px-4 py-3"/>
        {!forgot && <input required minLength={8} type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="كلمة المرور (8 أحرف على الأقل)" className="w-full rounded-xl border-2 border-sand bg-paper px-4 py-3"/>}
        <button disabled={busy} className="w-full rounded-2xl bg-brand px-4 py-3 font-extrabold text-white disabled:opacity-50">{busy ? "لحظة..." : signup ? "إنشاء حساب" : forgot ? "إرسال رابط الاستعادة" : "تسجيل الدخول"}</button>
      </form>
      {error && <p className="mt-4 rounded-xl bg-brand-soft p-3 text-sm font-bold">{error}</p>}
      <div className="mt-5 text-center text-sm font-bold text-muted">
        {forgot ? <a className="text-brand" href="/auth/sign-in">العودة لتسجيل الدخول</a> : signup ? <>عندك حساب؟ <a className="text-brand" href="/auth/sign-in">سجّلي دخول</a></> : <>معندكيش حساب؟ <a className="text-brand" href="/auth/sign-up">اعملي حساب</a><br/><a className="mt-3 inline-block text-brand" href="/auth/forgot-password">نسيتي كلمة المرور؟</a></>}
      </div>
    </section>
  </main>;
}

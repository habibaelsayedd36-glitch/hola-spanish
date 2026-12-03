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
  const [otp, setOtp] = useState("");
  const [step, setStep] = useState<"form" | "verify" | "reset">("form");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      if (step === "verify") {
        const result = await authClient.emailOtp.verifyEmail({ email, otp });
        if (result.error) throw new Error(result.error.message || "الكود غير صحيح");
        const session = await authClient.getSession();
        if (!session.data?.user) {
          const login = await authClient.signIn.email({ email, password });
          if (login.error) throw new Error(login.error.message || "تم التحقق، سجّلي دخولك");
        }
        window.location.href = "/";
        return;
      }
      if (step === "reset") {
        const result = await authClient.emailOtp.resetPassword({ email, otp, password });
        if (result.error) throw new Error(result.error.message || "تعذّر تغيير كلمة المرور");
        setStep("form"); setError("تم تغيير كلمة المرور. سجّلي دخولك بكلمة المرور الجديدة."); return;
      }
      if (view === "sign-up") {
        const result = await authClient.signUp.email({ email, password, name });
        if (result.error) throw new Error(result.error.message || "تعذّر إنشاء الحساب");
        setStep("verify");
        setError("بعتنالك كود تحقق على بريدك الإلكتروني. اكتبيه هنا لتفعيل الحساب.");
      } else if (view === "forgot-password") {
        const result = await authClient.forgetPassword.emailOtp({ email });
        if (result.error) throw new Error(result.error.message || "تعذّر إرسال كود الاستعادة");
        setStep("reset");
        setError("لو الإيميل مسجل، هيوصلك كود لاستعادة كلمة المرور.");
      } else {
        const result = await authClient.signIn.email({ email, password });
        if (result.error) {
          if (/email.*(not|isn.t)\s*verified/i.test(result.error.message || "")) {
            const sent = await authClient.emailOtp.sendVerificationOtp({ email, type: "email-verification" });
            if (sent.error) throw new Error(sent.error.message || "تعذّر إرسال كود التحقق");
            setStep("verify"); setError("حسابك محتاج تأكيد. بعتنالك كود جديد على الإيميل."); return;
          }
          throw new Error(result.error.message || "بيانات الدخول غير صحيحة");
        }
        window.location.href = "/";
      }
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
  const title = step === "verify" ? "تأكيد البريد الإلكتروني" : step === "reset" ? "تغيير كلمة المرور" : signup ? "اعملي حساب وابدئي رحلتك في الإسباني" : forgot ? "استعادة كلمة المرور" : "سجّلي دخولك وكمّلي تعلّم الإسباني";
  return <main dir="rtl" className="flex min-h-dvh items-center justify-center bg-paper px-4 py-10">
    <section className="w-full max-w-md rounded-3xl border-2 border-sand bg-surface p-7 shadow-xl">
      <div className="mb-2 text-center text-4xl">🦜</div>
      <h1 className="text-center text-3xl font-extrabold text-brand">هولا</h1>
      <p className="mb-7 mt-2 text-center font-bold text-muted">{title}</p>
      {step === "form" && !forgot && <button onClick={google} disabled={busy} className="mb-4 w-full rounded-2xl border-2 border-sand px-4 py-3 font-extrabold hover:bg-paper disabled:opacity-50">متابعة باستخدام Google</button>}
      {step === "form" && !forgot && <div className="mb-4 flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-sand"/><span>أو باستخدام الإيميل</span><span className="h-px flex-1 bg-sand"/></div>}
      <form onSubmit={submit} className="space-y-3">
        {signup && step === "form" && <input required value={name} onChange={e=>setName(e.target.value)} placeholder="الاسم" className="w-full rounded-xl border-2 border-sand bg-paper px-4 py-3"/>}
        <input required type="email" disabled={step !== "form"} value={email} onChange={e=>setEmail(e.target.value)} placeholder="البريد الإلكتروني" className="w-full rounded-xl border-2 border-sand bg-paper px-4 py-3"/>
        {step === "verify" && <input required inputMode="numeric" value={otp} onChange={e=>setOtp(e.target.value)} placeholder="كود التحقق" className="w-full rounded-xl border-2 border-sand bg-paper px-4 py-3"/>}
        {(step === "reset" || (step === "form" && !forgot)) && <input required minLength={8} type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder={step === "reset" ? "كلمة المرور الجديدة" : "كلمة المرور (8 أحرف على الأقل)"} className="w-full rounded-xl border-2 border-sand bg-paper px-4 py-3"/>}
        {step === "reset" && <input required inputMode="numeric" value={otp} onChange={e=>setOtp(e.target.value)} placeholder="كود الاستعادة" className="w-full rounded-xl border-2 border-sand bg-paper px-4 py-3"/>}
        <button disabled={busy} className="w-full rounded-2xl bg-brand px-4 py-3 font-extrabold text-white disabled:opacity-50">{busy ? "لحظة..." : step === "verify" ? "تأكيد البريد والدخول" : step === "reset" ? "حفظ كلمة المرور الجديدة" : signup ? "إنشاء حساب" : forgot ? "إرسال كود الاستعادة" : "تسجيل الدخول"}</button>
      </form>
      {error && <p className="mt-4 rounded-xl bg-brand-soft p-3 text-sm font-bold">{error}</p>}
      {step === "verify" && <button disabled={busy} onClick={async()=>{setBusy(true);const r=await authClient.emailOtp.sendVerificationOtp({email,type:"email-verification"});setError(r.error?.message || "بعتنا كود جديد على بريدك.");setBusy(false);}} className="mt-3 w-full text-sm font-bold text-brand">إعادة إرسال كود التحقق</button>}
      <div className="mt-5 text-center text-sm font-bold text-muted">
        {step !== "form" ? <button className="text-brand" onClick={()=>{setStep("form");setOtp("");setError("");}}>العودة</button> : forgot ? <a className="text-brand" href="/auth/sign-in">العودة لتسجيل الدخول</a> : signup ? <>عندك حساب؟ <a className="text-brand" href="/auth/sign-in">سجّلي دخول</a></> : <>معندكيش حساب؟ <a className="text-brand" href="/auth/sign-up">اعملي حساب</a><br/><a className="mt-3 inline-block text-brand" href="/auth/forgot-password">نسيتي كلمة المرور؟</a></>}
      </div>
    </section>
  </main>;
}

import { useEffect, useState } from "react";
import { applyActionCode, checkActionCode, getAuth } from "firebase/auth";
import { Link, useSearchParams } from "react-router-dom";
import { MailCheck, TriangleAlert } from "lucide-react";

export default function VerifyEmail() {
  const [params] = useSearchParams(); const [state, setState] = useState("loading");
  useEffect(() => { let active = true; const run = async () => { const mode = params.get("mode"); const code = params.get("oobCode"); if (mode !== "verifyEmail" || !code) return setState("invalid"); try { await checkActionCode(getAuth(), code); await applyActionCode(getAuth(), code); if (active) setState("success"); } catch (e) { if (active) setState(["auth/expired-action-code", "auth/invalid-action-code"].includes(e.code) ? "expired" : "error"); } }; run(); return () => { active = false; }; }, [params]);
  const success = state === "success"; const expired = state === "expired";
  return <main className="min-h-screen flex items-center justify-center bg-slate-50 px-5"><section className="w-full max-w-lg rounded-3xl bg-white p-8 text-center shadow-xl border border-indigo-100"><div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">{success ? <MailCheck size={34}/> : <TriangleAlert size={34}/>}</div><h1 className="text-3xl font-black text-slate-900">{success ? "Email Verified Successfully!" : expired ? "Verification link expired" : state === "loading" ? "Verifying your email…" : "Invalid verification link"}</h1><p className="mt-4 text-slate-600">{success ? "Your UniHelp account is now verified. Welcome to Nigeria's Next Student Super App." : expired ? "Request a new verification email from UniHelp and try again." : state === "loading" ? "Please wait while we securely confirm your email address." : "This link could not be verified. Please request a new one."}</p>{success && <Link to="/" className="mt-8 inline-block rounded-xl bg-indigo-600 px-6 py-3 font-bold text-white">Continue to UniHelp</Link>}</section></main>;
}

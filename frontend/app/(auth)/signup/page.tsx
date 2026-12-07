"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, Loader2, Check, X, Mail, Sparkles } from "lucide-react";

export default function SignupPage() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isConfirmedStep, setIsConfirmedStep] = useState(false);
  const [resendStatus, setResendStatus] = useState<string | null>(null);

  const supabase = createClient();

  // Password criteria check
  const hasMinLength = password.length >= 8;
  const hasNumber = /\d/.test(password);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanName = fullName.trim();
    if (!cleanName) {
      setErrorMsg("Please enter your full name.");
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }

    if (!hasMinLength || !hasNumber) {
      setErrorMsg("Password must meet all requirement criteria.");
      return;
    }

    setIsLoading(true);

    try {
      const origin = window.location.origin;
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            full_name: cleanName,
          },
          emailRedirectTo: `${origin}/auth/callback`,
        },
      });

      if (error) {
        if (error.message.includes("User already registered")) {
          setErrorMsg("An account with this email already exists. Try signing in.");
        } else {
          setErrorMsg(error.message);
        }
        setIsLoading(false);
        return;
      }

      // If Supabase requires email confirmation, session will be null
      if (data?.user && !data.session) {
        setIsConfirmedStep(true);
        setIsLoading(false);
      } else {
        // Immediate login -> redirect directly to dashboard work queue
        router.push("/today");
        router.refresh();
      }
    } catch {
      setErrorMsg("An unexpected connection error occurred. Please try again.");
      setIsLoading(false);
    }
  };

  const handleResendEmail = async () => {
    setResendStatus(null);
    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
      });
      if (error) {
        setResendStatus("Failed to resend confirmation email: " + error.message);
      } else {
        setResendStatus("Confirmation email resent successfully.");
      }
    } catch {
      setResendStatus("Failed to resend email. Please try again later.");
    }
  };


  if (isConfirmedStep) {
    return (
      <main className="min-h-screen flex flex-col justify-center items-center p-4 bg-[#f6faf7] text-[#10251a]">
        <div className="w-full max-w-[420px] bg-white border border-[#e5ece7] rounded-2xl p-6 sm:p-8 shadow-[0_10px_30px_rgba(28,69,48,0.06)] space-y-6 text-center text-[#10251a]">
          <div className="flex items-center justify-between pb-2 border-b border-[#e5ece7]">
            <Link href="/" className="flex items-center gap-2 font-extrabold text-base tracking-tight font-head">
              <span className="w-7 h-7 rounded-[9px] bg-gradient-to-br from-[#1ac77e] to-[#087753] flex items-center justify-center text-white shadow-xs">
                <Sparkles className="w-3.5 h-3.5" />
              </span>
              <span className="text-[#10251a]">SignalForge</span>
            </Link>
            <Link href="/" className="text-xs text-[#68786e] hover:text-[#10251a] transition-colors">
              ← Back to site
            </Link>
          </div>

          <div className="mx-auto w-12 h-12 rounded-full bg-[#eaf7ef] flex items-center justify-center text-[#0e9f6e]">
            <Mail className="h-6 w-6" />
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-bold font-head tracking-tight text-[#10251a]">
              Check your email
            </h1>
            <p className="text-sm text-[#68786e]">
              We sent a verification link to{" "}
              <span className="font-semibold text-[#10251a]">{email}</span>. Click the link to complete your signup.
            </p>
          </div>

          {resendStatus && (
            <p className="text-xs text-[#68786e]">{resendStatus}</p>
          )}

          <div className="space-y-3 pt-2">
            <Button
              variant="outline"
              className="w-full border-[#dce6df] text-[#10251a] hover:bg-[#f6faf7]"
              onClick={handleResendEmail}
            >
              Resend email
            </Button>
            <Link href="/login" className="block text-sm text-[#087753] hover:underline font-semibold">
              Return to sign in
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex flex-col justify-center items-center p-4 bg-[#f6faf7] text-[#10251a]">
      <div className="w-full max-w-[420px] bg-white border border-[#e5ece7] rounded-2xl p-6 sm:p-8 shadow-[0_10px_30px_rgba(28,69,48,0.06)] space-y-6 text-[#10251a]">
        <div className="flex items-center justify-between pb-2 border-b border-[#e5ece7]">
          <Link href="/" className="flex items-center gap-2 font-extrabold text-base tracking-tight font-head">
            <span className="w-7 h-7 rounded-[9px] bg-gradient-to-br from-[#1ac77e] to-[#087753] flex items-center justify-center text-white shadow-xs">
              <Sparkles className="w-3.5 h-3.5" />
            </span>
            <span className="text-[#10251a]">SignalForge</span>
          </Link>
          <Link href="/" className="text-xs text-[#68786e] hover:text-[#10251a] transition-colors">
            ← Back to site
          </Link>
        </div>

        <div className="space-y-1 text-center">
          <h1 className="text-2xl font-bold font-head tracking-tight text-[#10251a]">
            Create an account
          </h1>
          <p className="text-xs text-[#68786e]">
            Get started with your SignalForge workspace
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 text-sm rounded-md bg-[#fff0ed] text-[#e02424] border border-[#e02424]/30">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSignup} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="fullName" className="text-[#10251a]">Full name</Label>
            <Input
              id="fullName"
              type="text"
              placeholder="First and last name"
              autoComplete="name"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              disabled={isLoading}
              className="bg-white border-[#dce6df] text-[#10251a] placeholder:text-[#8ea598] focus-visible:ring-[#0e9f6e]"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-[#10251a]">Email address</Label>
            <Input
              id="email"
              type="email"
              placeholder="name@company.com"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
              className="bg-white border-[#dce6df] text-[#10251a] placeholder:text-[#8ea598] focus-visible:ring-[#0e9f6e]"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-[#10251a]">Password</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Create password"
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
                className="pr-10 bg-white border-[#dce6df] text-[#10251a] placeholder:text-[#8ea598] focus-visible:ring-[#0e9f6e]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#52645a] hover:text-[#10251a] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087753]"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>

            {/* Password requirements indicators (visible anytime so disabled button reason is clear) */}
            <div className="pt-2 space-y-1 text-xs">
              <div className={`flex items-center gap-1.5 ${hasMinLength ? "text-[#087753] font-medium" : "text-[#52645a]"}`}>
                {hasMinLength ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                <span>At least 8 characters</span>
              </div>
              <div className={`flex items-center gap-1.5 ${hasNumber ? "text-[#087753] font-medium" : "text-[#52645a]"}`}>
                {hasNumber ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                <span>At least 1 number</span>
              </div>
            </div>
          </div>

          <Button
            type="submit"
            className="w-full bg-[#087753] hover:bg-[#065c40] text-white font-semibold transition-colors disabled:bg-[#b8cec0] disabled:text-[#10251a] disabled:opacity-100"
            disabled={isLoading || !hasMinLength || !hasNumber}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Creating account...
              </>
            ) : (
              "Create account"
            )}
          </Button>
        </form>

        <p className="text-center text-sm text-[#52645a]">
          Already have an account?{" "}
          <Link
            href="/login"
            className="text-[#087753] hover:underline font-semibold"
          >
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}

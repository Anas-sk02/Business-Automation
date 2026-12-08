"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, Mail, Sparkles } from "lucide-react";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSent, setIsSent] = useState(false);

  const supabase = createClient();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }

    setIsLoading(true);
    try {
      const origin = window.location.origin;
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${origin}/auth/callback?next=/reset-password`,
      });

      if (error) {
        setErrorMsg(error.message);
        setIsLoading(false);
        return;
      }

      setIsSent(true);
      setIsLoading(false);
    } catch {
      setErrorMsg("An unexpected connection error occurred. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex flex-col justify-center items-center p-4 bg-[#f6faf7] text-[#10251a]">
      <div className="w-full max-w-[420px] bg-white border border-[#e5ece7] rounded-2xl p-6 sm:p-8 shadow-[0_10px_30px_rgba(28,69,48,0.06)] space-y-6 text-[#10251a]">
        <div className="flex items-center justify-between pb-2 border-b border-[#e5ece7]">
          <Link href="/" className="flex items-center gap-2 font-extrabold text-base tracking-tight font-head">
            <span className="w-7 h-7 rounded-[9px] bg-gradient-to-br from-[#1ac77e] to-[#087753] flex items-center justify-center text-white shadow-xs">
              <Sparkles className="w-3.5 h-3.5" />
            </span>
            <span>SignalForge</span>
          </Link>
          <Link href="/login" className="text-xs font-medium text-[#52645a] hover:text-[#10251a] transition-colors">
            ← Back to sign in
          </Link>
        </div>

        {isSent ? (
          <div className="space-y-6 text-center py-2">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-[#eaf7ef] text-[#087753] flex items-center justify-center">
              <Mail className="h-6 w-6" />
            </div>

            <div className="space-y-2">
              <h1 className="text-2xl font-bold font-head tracking-tight">Check your email</h1>
              <p className="text-sm text-[#4d5f54]">
                If an account exists for{" "}
                <span className="font-medium text-[#10251a]">{email.trim()}</span>, we sent a password reset link.
              </p>
            </div>

            <div className="space-y-3 pt-1">
              <Button
                type="button"
                variant="outline"
                className="w-full bg-white border-[#dce6df] text-[#10251a] hover:bg-[#f6faf7]"
                onClick={() => setIsSent(false)}
              >
                Use a different email
              </Button>
              <Link href="/login" className="block text-xs text-[#087753] hover:underline font-semibold">
                Return to sign in
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="space-y-1.5 text-center">
              <h1 className="text-2xl font-bold font-head tracking-tight">Reset your password</h1>
              <p className="text-xs text-[#52645a]">
                Enter the email linked to your account and we&apos;ll send a reset link.
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-3 text-sm rounded-xl bg-red-50 border border-red-200 text-red-700"
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="reset-email" className="text-[#10251a]">
                  Email address
                </Label>
                <Input
                  id="reset-email"
                  type="email"
                  placeholder="name@company.com"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={isLoading}
                  className="bg-white border-[#dce6df] text-[#10251a] placeholder:text-[#667a6f] focus-visible:ring-[#0e9f6e]"
                />
              </div>

              <Button
                type="submit"
                className="w-full bg-[#087753] hover:bg-[#065c40] text-white font-semibold transition-colors"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Sending reset link...
                  </>
                ) : (
                  "Send reset link"
                )}
              </Button>
            </form>

            <p className="text-center text-sm text-[#52645a]">
              Remember your password?{" "}
              <Link href="/login" className="text-[#087753] hover:underline font-semibold">
                Sign in
              </Link>
            </p>
          </>
        )}
      </div>
    </main>
  );
}

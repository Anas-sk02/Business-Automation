"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Check, Eye, EyeOff, Loader2, Sparkles, X } from "lucide-react";

export default function ResetPasswordPage() {
  const router = useRouter();
  const supabase = createClient();

  const [hasSession, setHasSession] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const hasMinLength = password.length >= 8;
  const hasNumber = /\d/.test(password);

  useEffect(() => {
    let ignore = false;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!ignore) setHasSession(Boolean(data.session));
      })
      .catch(() => {
        if (!ignore) setHasSession(false);
      });
    return () => {
      ignore = true;
    };
  }, [supabase]);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!hasMinLength || !hasNumber) {
      setErrorMsg("Password must meet all requirement criteria.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match.");
      return;
    }

    setIsLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setErrorMsg(error.message);
        setIsLoading(false);
        return;
      }

      router.push("/today");
      router.refresh();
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

        {hasSession === null ? (
          <div className="py-10 flex flex-col items-center gap-3 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-[#087753]" />
            <p className="text-xs text-[#52645a]">Verifying reset session...</p>
          </div>
        ) : !hasSession ? (
          <div className="space-y-4 text-center py-2">
            <h1 className="text-2xl font-bold font-head tracking-tight">Reset link expired or missing</h1>
            <p className="text-sm text-[#4d5f54]">
              Open the password reset link from your email inbox, or request a fresh one below.
            </p>
            <Link
              href="/forgot-password"
              className="inline-flex items-center justify-center w-full h-10 rounded-lg bg-[#087753] hover:bg-[#065c40] text-white text-sm font-semibold transition-colors"
            >
              Request new reset link
            </Link>
          </div>
        ) : (
          <>
            <div className="space-y-1.5 text-center">
              <h1 className="text-2xl font-bold font-head tracking-tight">Set a new password</h1>
              <p className="text-xs text-[#52645a]">
                Choose a strong password for your SignalForge workspace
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

            <form onSubmit={handleUpdatePassword} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="new-password" className="text-[#10251a]">
                  New password
                </Label>
                <div className="relative">
                  <Input
                    id="new-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Create new password"
                    autoComplete="new-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isLoading}
                    className="pr-10 bg-white border-[#dce6df] text-[#10251a] placeholder:text-[#667a6f] focus-visible:ring-[#0e9f6e]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#52645a] hover:text-[#10251a] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087753]"
                    aria-label={showPassword ? "Hide new password" : "Show new password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                <div className="space-y-1 pt-1 text-xs">
                  <div className={`flex items-center gap-1.5 ${hasMinLength ? "text-[#087753] font-medium" : "text-[#4d5f54]"}`}>
                    {hasMinLength ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                    <span>At least 8 characters</span>
                  </div>
                  <div className={`flex items-center gap-1.5 ${hasNumber ? "text-[#087753] font-medium" : "text-[#4d5f54]"}`}>
                    {hasNumber ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
                    <span>At least 1 number</span>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirm-password" className="text-[#10251a]">
                  Confirm password
                </Label>
                <div className="relative">
                  <Input
                    id="confirm-password"
                    type={showConfirm ? "text" : "password"}
                    placeholder="Re-enter password"
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={isLoading}
                    className="pr-10 bg-white border-[#dce6df] text-[#10251a] placeholder:text-[#667a6f] focus-visible:ring-[#0e9f6e]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm(!showConfirm)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#52645a] hover:text-[#10251a] transition-colors rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#087753]"
                    aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                  >
                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                className="w-full bg-[#087753] hover:bg-[#065c40] text-white font-semibold transition-colors"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Updating password...
                  </>
                ) : (
                  "Update password"
                )}
              </Button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}

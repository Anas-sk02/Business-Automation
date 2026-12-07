"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, Loader2, Sparkles } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Enforce safe relative redirect: must start with single '/' and not '//' or '/\'
  const rawRedirect = searchParams.get("redirectedFrom");
  const isSafeRelative =
    rawRedirect &&
    rawRedirect.startsWith("/") &&
    !rawRedirect.startsWith("//") &&
    !rawRedirect.startsWith("/\\");
  // Default to "/today" (dashboard) so successful login always opens the user work queue
  const targetRedirect = isSafeRelative && rawRedirect !== "/" ? rawRedirect : "/today";

  // Handle errors passed via search parameters (e.g. from /auth/callback)
  const callbackError = searchParams.get("error");
  const initialError =
    callbackError === "auth_callback_failed"
      ? "Authentication link expired or invalid. Please sign in again."
      : callbackError === "config_missing"
      ? "Application configuration error. Please contact support."
      : callbackError
      ? "Authentication failed. Please sign in."
      : null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(initialError);
  const [isLoading, setIsLoading] = useState(false);

  const supabase = createClient();

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setErrorMsg("Please enter a valid email address.");
      return;
    }

    if (!password) {
      setErrorMsg("Please enter your password.");
      return;
    }

    setIsLoading(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        if (error.message.includes("Invalid login credentials")) {
          setErrorMsg("Email or password is incorrect.");
        } else if (error.message.includes("Email not confirmed")) {
          setErrorMsg("Check your email to confirm your account.");
        } else {
          setErrorMsg(error.message);
        }
        setIsLoading(false);
        return;
      }

      router.push(targetRedirect);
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
            <span className="text-[#10251a]">SignalForge</span>
          </Link>
          <Link href="/" className="text-xs text-[#68786e] hover:text-[#10251a] transition-colors">
            ← Back to site
          </Link>
        </div>

        <div className="space-y-1 text-center">
          <h1 className="text-2xl font-bold font-head tracking-tight text-[#10251a]">
            Welcome back
          </h1>
          <p className="text-xs text-[#68786e]">
            Sign in to your work queue
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 text-sm rounded-md bg-[#fff0ed] text-[#e02424] border border-[#e02424]/30">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleEmailLogin} className="space-y-4">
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
            <div className="flex justify-between items-center">
              <Label htmlFor="password" className="text-[#10251a]">Password</Label>
              <Link
                href="/forgot-password"
                className="text-xs text-[#68786e] hover:text-[#10251a] transition-colors"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter password"
                autoComplete="current-password"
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
          </div>

          <Button
            type="submit"
            className="w-full bg-[#087753] hover:bg-[#065c40] text-white font-semibold transition-colors"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Signing in...
              </>
            ) : (
              "Sign in"
            )}
          </Button>
        </form>

        <p className="text-center text-sm text-[#52645a]">
          Don&apos;t have an account?{" "}
          <Link
            href="/signup"
            className="text-[#087753] hover:underline font-semibold"
          >
            Create account
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}


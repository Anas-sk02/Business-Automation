"use client";

import { useState, useEffect, Suspense } from "react";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { RealtimeProvider } from "@/components/providers/RealtimeProvider";
import { api } from "@/lib/api";
import { createClient } from "@/lib/supabase";
import type { UserProfile, ResponseEnvelope } from "@/types";

interface AppShellProps {
  children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isTabletCollapsed, setIsTabletCollapsed] = useState(false);

  // Fetch authenticated user profile with graceful fallback
  useEffect(() => {
    let isMounted = true;

    async function loadProfile() {
      const supabase = createClient();
      try {
        // Read local session immediately (no network hop) and fetch backend profile in parallel
        const [sessionRes, meRes] = await Promise.allSettled([
          supabase.auth.getSession(),
          api.get<ResponseEnvelope<UserProfile>>("/api/auth/me"),
        ]);

        if (isMounted && meRes.status === "fulfilled" && meRes.value?.data) {
          setUserProfile(meRes.value.data);
          return;
        }

        const sessionUser =
          sessionRes.status === "fulfilled" ? sessionRes.value?.data?.session?.user : null;
        if (isMounted && sessionUser) {
          setUserProfile({
            id: sessionUser.id,
            email: sessionUser.email || "",
            full_name: (sessionUser.user_metadata?.full_name as string) || null,
            company_name: null,
            whatsapp_number: null,
            service_descriptions: [],
            pricing_info: {},
            timezone: "UTC",
            created_at: sessionUser.created_at,
            updated_at: sessionUser.created_at,
          });
        }
      } catch {
        // Graceful error handling retaining cached/session identity
      }
    }

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  // Collapse sidebar to icon rail between 768px and 1024px per UI-UX.md Section 4
  useEffect(() => {
    function handleResize() {
      if (window.innerWidth < 1024 && window.innerWidth >= 768) {
        setIsTabletCollapsed(true);
      } else {
        setIsTabletCollapsed(false);
      }
    }

    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return (
    <RealtimeProvider>
      <div className="flex h-dvh w-full bg-background overflow-hidden">
      {/* Desktop & Tablet Sidebar */}
      <div className="hidden md:flex shrink-0 h-full">
        <Suspense fallback={<aside className="w-56 h-full bg-card border-r border-border" />}>
          <Sidebar isCollapsed={isTabletCollapsed} />
        </Suspense>
      </div>

      {/* Mobile Sidebar Sheet */}
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="p-0 w-64 border-r border-border bg-card">
          <Suspense fallback={<div className="p-4" />}>
            <Sidebar onNavigate={() => setMobileMenuOpen(false)} />
          </Suspense>
        </SheetContent>
      </Sheet>

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 min-w-0 h-full overflow-hidden">
        <Suspense fallback={<header className="h-14 bg-card border-b border-border" />}>
          <Header
            userProfile={userProfile}
            onMobileMenuToggle={() => setMobileMenuOpen(true)}
          />
        </Suspense>
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-3.5 sm:p-4 md:p-6 lg:p-8">
          <div className="w-full max-w-7xl mx-auto min-w-0">{children}</div>
        </main>
      </div>
    </div>
    </RealtimeProvider>
  );
}

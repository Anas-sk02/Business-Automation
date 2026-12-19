"use client";

import { useEffect, useState, useCallback, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { createClient } from "@/lib/supabase";
import { api } from "@/lib/api";
import { useRealtimeEvent } from "@/components/providers/RealtimeProvider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Bell,
  Menu,
  Sun,
  Moon,
  LogOut,
  Settings,
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Info,
} from "lucide-react";
import type {
  UserProfile,
  AppNotification,
  NotificationListResponse,
  ResponseEnvelope,
  WhatsAppSessionStatus,
} from "@/types";

interface HeaderProps {
  userProfile?: UserProfile | null;
  onMobileMenuToggle?: () => void;
}

type HeaderFetchResults = [
  PromiseSettledResult<ResponseEnvelope<NotificationListResponse>>,
  PromiseSettledResult<ResponseEnvelope<WhatsAppSessionStatus>>,
];

// Coalesce concurrent Header data fetches (e.g. React StrictMode double-mounts in dev)
// without aborting in-flight requests.
let inFlightHeaderFetch: Promise<HeaderFetchResults> | null = null;

function fetchHeaderPayloads(): Promise<HeaderFetchResults> {
  if (!inFlightHeaderFetch) {
    inFlightHeaderFetch = Promise.allSettled([
      api.get<ResponseEnvelope<NotificationListResponse>>("/api/notifications"),
      api.get<ResponseEnvelope<WhatsAppSessionStatus>>("/api/whatsapp/session/status"),
    ]).finally(() => {
      inFlightHeaderFetch = null;
    });
  }
  return inFlightHeaderFetch;
}

function formatRelativeTime(dateString?: string | null): string {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (isNaN(date.getTime())) return "";
  const now = new Date();
  const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffSec < 60) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour}h ago`;
  const diffDay = Math.floor(diffHour / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString();
}

function getNotificationIcon(type: string) {
  switch (type) {
    case "action_required":
      return <AlertCircle className="h-4 w-4 text-amber-500 shrink-0" />;
    case "warning":
      return <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />;
    case "success":
      return <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />;
    case "error":
      return <AlertCircle className="h-4 w-4 text-rose-500 shrink-0" />;
    case "info":
    default:
      return <Info className="h-4 w-4 text-blue-500 shrink-0" />;
  }
}

export function Header({ userProfile, onMobileMenuToggle }: HeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { setTheme, theme } = useTheme();
  const supabase = createClient();

  const isHydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [whatsappStatus, setWhatsappStatus] = useState<WhatsAppSessionStatus | null>(null);
  const [isSigningOut, setIsSigningOut] = useState(false);

  // Determine dynamic title from pathname
  const getPageTitle = (path: string): string => {
    if (path === "/today" || path === "/") return "Today";
    if (path.startsWith("/inbox")) return "Inbox";
    if (path.startsWith("/campaigns/new")) return "New campaign";
    if (path.startsWith("/campaigns")) return "Campaigns";
    if (path.startsWith("/leads")) return "Lead details";
    if (path.startsWith("/pipeline")) return "Pipeline";
    if (path.startsWith("/tasks")) return "Tasks";
    if (path.startsWith("/analytics")) return "Analytics";
    if (path.startsWith("/templates")) return "Templates";
    if (path.startsWith("/settings")) return "Settings";
    return "SignalForge";
  };

  const applyHeaderResults = useCallback(
    ([notifRes, waRes]: HeaderFetchResults) => {
      if (notifRes.status === "fulfilled") {
        const payload = notifRes.value?.data || (notifRes.value as unknown as NotificationListResponse);
        if (payload) {
          setNotifications(payload.notifications || []);
          setUnreadCount(payload.unread_count || 0);
        }
      }

      if (waRes.status === "fulfilled") {
        const statusPayload = waRes.value?.data || (waRes.value as unknown as WhatsAppSessionStatus);
        if (statusPayload) {
          setWhatsappStatus(statusPayload);
        }
      } else {
        setWhatsappStatus((prev) =>
          prev ?? {
            session_name: "default",
            status: "SERVICE_UNAVAILABLE",
            connected: false,
          }
        );
      }
    },
    []
  );

  const loadHeaderData = useCallback(async () => {
    const results = await fetchHeaderPayloads();
    applyHeaderResults(results);
  }, [applyHeaderResults]);

  // Poll notifications and WhatsApp/quota status every 30 seconds when tab is visible
  useEffect(() => {
    let ignore = false;

    fetchHeaderPayloads().then((results) => {
      if (!ignore) {
        applyHeaderResults(results);
      }
    });

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        loadHeaderData();
      }
    };

    const handleWhatsAppStatusUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<WhatsAppSessionStatus>;
      if (customEvent?.detail) {
        setWhatsappStatus((prev) => ({
          ...prev,
          ...customEvent.detail,
        }));
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("whatsapp:status-updated", handleWhatsAppStatusUpdate);

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        loadHeaderData();
      }
    }, 30000);

    return () => {
      ignore = true;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("whatsapp:status-updated", handleWhatsAppStatusUpdate);
      clearInterval(interval);
    };
  }, [applyHeaderResults, loadHeaderData]);

  // Live SSE updates: instant WhatsApp pill sync, daily quota count, and notifications
  useRealtimeEvent((event) => {
    if (event.type === "whatsapp.session" && event.data) {
      setWhatsappStatus((prev) => ({
        session_name:
          (event.data.session_name as string) || prev?.session_name || "default",
        status:
          (event.data.status as WhatsAppSessionStatus["status"]) ||
          prev?.status ||
          "UNKNOWN",
        connected: Boolean(event.data.connected),
        phone_number:
          (event.data.phone_number as string | null | undefined) ??
          prev?.phone_number,
        push_name:
          (event.data.push_name as string | null | undefined) ?? prev?.push_name,
        single_session_mode: prev?.single_session_mode,
        daily_sent_count: prev?.daily_sent_count,
        daily_send_limit: prev?.daily_send_limit,
        provider: prev?.provider,
      }));
    } else if (
      event.type === "whatsapp.message" &&
      event.data?.direction === "outbound"
    ) {
      setWhatsappStatus((prev) =>
        prev
          ? {
              ...prev,
              daily_sent_count: (prev.daily_sent_count ?? 0) + 1,
            }
          : prev
      );
    } else if (event.type === "notification.new" && event.data?.notification) {
      const incoming = event.data.notification as AppNotification;
      setNotifications((prev) => {
        if (prev.some((n) => n.id === incoming.id)) return prev;
        return [incoming, ...prev].slice(0, 20);
      });
      setUnreadCount((c) => c + 1);
    }
  });

  const handleMarkAllRead = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.put("/api/notifications/read-all");
      setNotifications((prev) =>
        prev.map((n) => ({ ...n, is_read: true, read_at: new Date().toISOString() }))
      );
      setUnreadCount(0);
    } catch {
      // Ignore error
    }
  };

  const handleNotificationClick = async (item: AppNotification) => {
    try {
      if (!item.is_read) {
        await api.put(`/api/notifications/${item.id}/read`);
        setNotifications((prev) =>
          prev.map((n) =>
            n.id === item.id ? { ...n, is_read: true, read_at: new Date().toISOString() } : n
          )
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch {
      // Non-blocking
    }

    setIsNotificationsOpen(false);

    // Sanitize link_url to prevent open redirect vulnerabilities
    if (
      item.link_url &&
      typeof item.link_url === "string" &&
      item.link_url.startsWith("/") &&
      !item.link_url.startsWith("//")
    ) {
      router.push(item.link_url);
    }
  };

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await supabase.auth.signOut({ scope: "local" });
    } catch {
      // Proceed with hard redirect even if local cleanup throws
    } finally {
      window.location.replace("/login");
    }
  };

  const displayName = userProfile?.full_name || userProfile?.email || "Account";
  const userInitial = (displayName[0] || "U").toUpperCase();

  return (
    <header className="h-14 bg-card border-b border-border px-3 sm:px-4 md:px-6 flex items-center justify-between gap-2 shrink-0 select-none">
      {/* Left: Mobile hamburger + Page Title */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
        {onMobileMenuToggle && (
          <button
            onClick={onMobileMenuToggle}
            className="inline-flex items-center justify-center h-10 w-10 -ml-1.5 sm:-ml-2 md:hidden text-muted-foreground hover:text-foreground rounded-md hover:bg-muted/50 shrink-0"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}
        <span className="text-sm sm:text-base font-semibold text-foreground tracking-tight truncate">
          {getPageTitle(pathname)}
        </span>
      </div>

      {/* Right: Notifications popover + Status pills + Theme toggle + User dropdown menu */}
      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        {/* Live WhatsApp Session Status Pill */}
        {(() => {
          const isConnected = Boolean(whatsappStatus?.connected);
          const isOffline = whatsappStatus?.status === "SERVICE_UNAVAILABLE";
          const isAuthError = whatsappStatus?.status === "AUTH_ERROR";
          const isChecking = whatsappStatus === null;
          const label = isChecking
            ? "Checking WhatsApp..."
            : isConnected
            ? "WhatsApp Active"
            : isOffline
            ? "WhatsApp Offline"
            : isAuthError
            ? "WhatsApp Auth Error"
            : "WhatsApp Unlinked";
          const pillStyle = isChecking
            ? "text-muted-foreground border-border bg-surface"
            : isConnected
            ? "text-good dark:text-emerald-400 border-border bg-surface"
            : isOffline || isAuthError
            ? "text-problem dark:text-rose-400 border-problem/30 bg-problem/5"
            : "text-caution dark:text-amber-300 border-caution/30 bg-caution/5";
          const dotStyle = isChecking
            ? "bg-muted-foreground"
            : isConnected
            ? "bg-good animate-pulse"
            : isOffline || isAuthError
            ? "bg-problem"
            : "bg-caution";

          const compactLabel = isChecking
            ? "Checking..."
            : isConnected
            ? "WhatsApp"
            : isOffline
            ? "WA Offline"
            : isAuthError
            ? "WA Error"
            : "Unlinked";

          return (
            <Link
              href="/settings?tab=whatsapp"
              data-testid="header-whatsapp-status"
              className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-full border text-[10px] font-bold shadow-2xs hover:opacity-90 transition-opacity shrink-0 ${pillStyle}`}
              title="Open WhatsApp connection settings"
            >
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotStyle}`} aria-hidden="true" />
              <span className="sm:hidden">{compactLabel}</span>
              <span className="hidden sm:inline">{label}</span>
            </Link>
          );
        })()}

        {/* Live Daily Quota Pill */}
        <Link
          href="/analytics"
          data-testid="header-daily-quota"
          className="hidden sm:inline-flex items-center text-[10px] text-secondary-foreground bg-secondary border border-primary/15 rounded-full px-2.5 py-1 font-medium hover:opacity-90 transition-opacity tabular-nums"
          title="Daily WhatsApp outreach quota"
        >
          <span>Today{" "}</span>
          <b className="text-secondary-foreground ml-1 font-bold">
            {typeof whatsappStatus?.daily_sent_count === "number" &&
            typeof whatsappStatus?.daily_send_limit === "number"
              ? `${whatsappStatus.daily_sent_count} / ${whatsappStatus.daily_send_limit}`
              : "— / —"}
          </b>
        </Link>

        {/* Theme Toggle Button (Light / Soft Dark) */}
        <button
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          className="relative inline-flex items-center justify-center h-10 w-10 sm:h-8 sm:w-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          title={isHydrated ? `Switch to ${theme === "dark" ? "light" : "dark"} mode` : "Toggle theme"}
          aria-label="Toggle theme"
        >
          <Sun className="h-4 w-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0 text-amber-600" />
          <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100 text-emerald-400" />
        </button>

        {/* Notification Bell */}
        <DropdownMenu
          open={isNotificationsOpen}
          onOpenChange={(open) => {
            setIsNotificationsOpen(open);
            if (open) {
              loadHeaderData();
            }
          }}
        >
          <div className="relative inline-flex">
            <DropdownMenuTrigger
              className="relative inline-flex items-center justify-center h-10 w-10 sm:h-8 sm:w-8 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
              aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ""}`}
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
            </DropdownMenuTrigger>
            {unreadCount > 0 && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9px] font-bold text-primary-foreground animate-in zoom-in-50"
              >
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </div>
          <DropdownMenuContent align="end" className="w-[calc(100vw-1.5rem)] max-w-96 p-3 space-y-2">
            <div className="flex justify-between items-center pb-2 border-b border-border">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-foreground">Notifications</span>
                {unreadCount > 0 && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-primary/10 text-primary">
                    {unreadCount} new
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  onClick={handleMarkAllRead}
                  className="text-[11px] text-muted-foreground hover:text-foreground font-medium transition-colors"
                >
                  Mark all read
                </button>
              )}
            </div>

            {notifications.length === 0 ? (
              /* Honest Empty State */
              <div className="py-6 px-2 text-center text-xs text-muted-foreground space-y-1">
                <p className="font-medium text-foreground">No notifications</p>
                <p className="text-[11px] leading-relaxed">
                  When campaigns finish running or leads reply, you’ll see them here.
                </p>
              </div>
            ) : (
              <div className="max-h-80 overflow-y-auto -mx-1 px-1 divide-y divide-border/40">
                {notifications.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => handleNotificationClick(item)}
                    className={`p-2.5 rounded-md cursor-pointer transition-colors text-left flex gap-2.5 items-start ${
                      item.is_read
                        ? "hover:bg-muted/40 opacity-75 hover:opacity-100"
                        : "bg-primary/5 hover:bg-primary/10"
                    }`}
                  >
                    <div className="mt-0.5">{getNotificationIcon(item.type)}</div>
                    <div className="flex-1 min-w-0 space-y-0.5">
                      <div className="flex items-center justify-between gap-1">
                        <p
                          className={`text-xs truncate ${
                            item.is_read
                              ? "font-normal text-foreground"
                              : "font-semibold text-foreground"
                          }`}
                        >
                          {item.title}
                        </p>
                        <span className="text-[10px] text-muted-foreground shrink-0">
                          {formatRelativeTime(item.created_at)}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground line-clamp-2 leading-relaxed">
                        {item.message}
                      </p>
                    </div>
                    {!item.is_read && (
                      <span className="h-1.5 w-1.5 rounded-full bg-primary mt-1.5 shrink-0" />
                    )}
                  </div>
                ))}
              </div>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* User Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger
            className="group inline-flex items-center justify-center sm:justify-start gap-2 h-10 min-w-10 sm:h-8 sm:min-w-0 px-2 sm:pl-2 sm:pr-2 rounded-lg border border-transparent hover:border-border/70 text-xs font-medium hover:bg-muted/50 data-popup-open:border-primary/40 data-popup-open:bg-muted/50 transition-all"
          >
            <div className="w-5 h-5 rounded-full bg-secondary text-primary flex items-center justify-center font-bold text-[10px]">
              {userInitial}
            </div>
            <span className="max-w-[120px] truncate hidden sm:inline">
              {displayName}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground hidden sm:inline transition-transform duration-200 group-data-popup-open:rotate-180" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-xs font-medium leading-none text-foreground truncate">
                    {userProfile?.full_name || "User"}
                  </p>
                  <p className="text-[11px] leading-none text-muted-foreground truncate">
                    {userProfile?.email}
                  </p>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />

            <DropdownMenuItem
              onClick={() => router.push("/settings")}
              className="cursor-pointer text-xs flex items-center gap-2"
            >
              <Settings className="h-3.5 w-3.5" />
              Settings & profile
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            <DropdownMenuItem
              disabled={isSigningOut}
              onClick={handleSignOut}
              className="text-xs text-problem focus:text-problem cursor-pointer flex items-center gap-2"
            >
              <LogOut className="h-3.5 w-3.5" />
              {isSigningOut ? "Signing out..." : "Sign out"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}

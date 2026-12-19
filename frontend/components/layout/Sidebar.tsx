"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck2,
  Target,
  Columns3,
  Inbox,
  CheckSquare,
  BarChart3,
  MessageSquareQuote,
  Settings,
  Sparkles,
} from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const mainNavItems: NavItem[] = [
  { label: "Today", href: "/today", icon: CalendarCheck2 },
  { label: "Inbox", href: "/inbox", icon: Inbox },
  { label: "Campaigns", href: "/campaigns", icon: Target },
  { label: "Pipeline", href: "/pipeline", icon: Columns3 },
  { label: "Tasks", href: "/tasks", icon: CheckSquare },
  { label: "Analytics", href: "/analytics", icon: BarChart3 },
];

const secondaryNavItems: NavItem[] = [
  { label: "Templates", href: "/templates", icon: MessageSquareQuote },
  { label: "Settings", href: "/settings", icon: Settings },
];

interface SidebarProps {
  isCollapsed?: boolean;
  onNavigate?: () => void;
}

export function Sidebar({ isCollapsed = false, onNavigate }: SidebarProps) {
  const pathname = usePathname();

  const isItemActive = (href: string) => {
    if (href === "/today") {
      return pathname === "/today";
    }
    return pathname.startsWith(href);
  };

  return (
    <aside
      className={`h-full bg-sidebar border-r border-sidebar-border flex flex-col justify-between transition-all duration-200 select-none ${
        isCollapsed ? "w-16" : "w-56"
      }`}
    >
      <div className="flex flex-col flex-1 py-4">
        {/* Brand / Logo */}
        <div className="px-4 mb-6 flex items-center h-8">
            <Link
              href="/"
              prefetch={false}
              onClick={onNavigate}
              className="flex items-center gap-2.5 text-foreground font-semibold tracking-tight text-base group"
            >
            <div className="w-7 h-7 rounded-[8px] bg-gradient-to-br from-[#1ac77e] to-[#087753] flex items-center justify-center text-white shadow-xs group-hover:scale-105 transition-transform shrink-0">
              <Sparkles className="w-3.5 h-3.5" />
            </div>
            {!isCollapsed && <span className="font-head font-bold text-[15px] tracking-tight">SignalForge</span>}
          </Link>
        </div>

        {/* Primary Navigation */}
        <nav className="space-y-1 px-2">
          {mainNavItems.map((item) => {
            const Icon = item.icon;
            const active = isItemActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                onClick={onNavigate}
                title={isCollapsed ? item.label : undefined}
                className={`flex items-center gap-3 px-3 py-2 text-sm rounded-lg transition-colors ${
                  active
                    ? "bg-secondary text-secondary-foreground font-semibold border border-primary/15 shadow-2xs"
                    : "text-foreground/75 font-medium hover:bg-muted/75 hover:text-foreground"
                } ${isCollapsed ? "justify-center px-0" : ""}`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                {!isCollapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Secondary Navigation (Templates & Settings) */}
      <div className="p-2 border-t border-sidebar-border space-y-1">
        {secondaryNavItems.map((item) => {
          const Icon = item.icon;
          const active = isItemActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              onClick={onNavigate}
              title={isCollapsed ? item.label : undefined}
              className={`flex items-center gap-3 px-3 py-2 text-sm rounded-lg transition-colors ${
                active
                  ? "bg-secondary text-secondary-foreground font-semibold border border-primary/15 shadow-2xs"
                  : "text-foreground/75 font-medium hover:bg-muted/75 hover:text-foreground"
              } ${isCollapsed ? "justify-center px-0" : ""}`}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              {!isCollapsed && <span>{item.label}</span>}
            </Link>
          );
        })}
      </div>
    </aside>
  );
}

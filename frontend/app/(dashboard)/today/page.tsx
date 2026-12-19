"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import type {
  Campaign,
  PaginatedEnvelope,
  CampaignStatus,
  TaskListResponse,
  TaskResponse,
  PipelineBoardResponse,
} from "@/types";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, ArrowRight, AlertCircle, ExternalLink, RefreshCw } from "lucide-react";

function getStatusBadge(status: CampaignStatus) {
  switch (status) {
    case "draft":
      return {
        label: "Draft",
        dotClass: "bg-muted-foreground",
        badgeClass: "border-border text-muted-foreground",
      };
    case "discovering":
      return {
        label: "Finding leads",
        dotClass: "bg-primary animate-pulse",
        badgeClass: "border-primary/30 text-primary bg-secondary",
      };
    case "discovery_complete":
      return {
        label: "Leads found",
        dotClass: "bg-good",
        badgeClass: "border-good/30 text-good bg-good-soft",
      };
    case "auditing":
      return {
        label: "Auditing",
        dotClass: "bg-caution animate-pulse",
        badgeClass: "border-caution/30 text-caution bg-caution-soft",
      };
    case "active":
      return {
        label: "Active",
        dotClass: "bg-good",
        badgeClass: "border-good/30 text-good bg-good-soft",
      };
    case "paused":
      return {
        label: "Paused",
        dotClass: "bg-caution",
        badgeClass: "border-caution/30 text-caution bg-caution-soft",
      };
    case "completed":
      return {
        label: "Completed",
        dotClass: "bg-primary",
        badgeClass: "border-primary/30 text-primary bg-secondary",
      };
    default:
      return {
        label: status,
        dotClass: "bg-muted-foreground",
        badgeClass: "border-border text-muted-foreground",
      };
  }
}

function getTaskTypeChip(taskType: string) {
  switch (taskType) {
    case "review_reply":
      return { label: "Replied", style: "border-primary/35 text-secondary-foreground bg-secondary" };
    case "approve_message":
      return { label: "Draft", style: "border-blue-300 dark:border-blue-800/60 text-blue-800 dark:text-blue-400 bg-blue-100/90 dark:bg-blue-950/40" };
    case "callback":
      return { label: "Callback", style: "border-amber-300 dark:border-amber-800/60 text-amber-800 dark:text-amber-400 bg-amber-100/90 dark:bg-amber-950/40" };
    case "schedule_meeting":
      return { label: "Meeting", style: "border-emerald-300 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-400 bg-emerald-100/90 dark:bg-emerald-950/40" };
    default:
      return { label: "Task", style: "border-border text-muted-foreground bg-muted" };
  }
}

export default function TodayPage() {
  const router = useRouter();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [tasksData, setTasksData] = useState<TaskListResponse | null>(null);
  const [pipelineData, setPipelineData] = useState<PipelineBoardResponse | null>(null);
  const [upcomingTasks, setUpcomingTasks] = useState<TaskResponse[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fetchTodayPayloads = () =>
    Promise.allSettled([
      api.get<PaginatedEnvelope<Campaign>>("/api/campaigns"),
      api.get<{ data: TaskListResponse }>("/api/tasks"),
      api.get<{ data: PipelineBoardResponse }>("/api/pipeline"),
      api.get<{ data: TaskResponse[] }>("/api/tasks/upcoming?limit=10"),
    ]);

  const applyTodayResults = useCallback(
    (results: Awaited<ReturnType<typeof fetchTodayPayloads>>) => {
      const [campRes, tasksRes, pipeRes, upcomingRes] = results;
      if (campRes.status === "fulfilled") setCampaigns(campRes.value.data || []);
      if (tasksRes.status === "fulfilled") setTasksData(tasksRes.value.data);
      if (pipeRes.status === "fulfilled") setPipelineData(pipeRes.value.data);
      if (upcomingRes.status === "fulfilled") setUpcomingTasks(upcomingRes.value.data || []);
      if (results.some((r) => r.status === "rejected")) {
        setLoadError("Failed to load some workspace data. Please check backend connectivity and retry.");
      }
    },
    []
  );

  const loadTodayData = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const results = await fetchTodayPayloads();
      applyTodayResults(results);
    } catch {
      setLoadError("Failed to load workspace data. Please check backend connectivity and retry.");
    } finally {
      setIsLoading(false);
    }
  }, [applyTodayResults]);

  useEffect(() => {
    let ignore = false;
    fetchTodayPayloads()
      .then((results) => {
        if (!ignore) applyTodayResults(results);
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [applyTodayResults]);

  // Compute live 4 metrics per UI-UX.md Section 6.2
  const repliesWaitingCount = pipelineData?.stage_counts?.["replied"] || 0;
  const draftsToApproveCount =
    tasksData?.tasks?.filter(
      (t) => t.task_type === "approve_message" && t.status !== "completed"
    ).length || 0;
  const followupsDueCount = pipelineData?.stage_counts?.["followup_due"] || 0;
  const tasksOverdueCount = tasksData?.counts?.overdue || 0;

  return (
    <div className="space-y-8">
      {/* Page Heading */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Today
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Your daily outreach and review work queue
          </p>
        </div>
        <Link href="/campaigns/new">
          <Button className="h-10 sm:h-9">
            <Plus className="mr-1.5 h-4 w-4" />
            New campaign
          </Button>
        </Link>
      </div>

      {loadError && (
        <div
          role="alert"
          className="p-3.5 rounded-md bg-problem-soft border border-problem/30 text-problem flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{loadError}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={loadTodayData}
            className="h-8 bg-card text-foreground shrink-0 self-start sm:self-auto"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Retry
          </Button>
        </div>
      )}

      {/* Four Work Queue Metrics in Single Line with Dividers per UI-UX.md Section 6.2 */}
      <div className="p-2 sm:py-3 sm:px-4 rounded-xl bg-card border border-border shadow-xs flex flex-wrap items-center gap-1 sm:gap-2 text-sm">
        <Link
          href="/pipeline"
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-all duration-150"
        >
          <span className="font-bold text-foreground tabular-nums text-base">
            {isLoading ? <span className="inline-block w-4 h-4 rounded bg-muted animate-pulse align-middle" /> : repliesWaitingCount}
          </span>
          <span className="text-xs sm:text-sm">replies waiting</span>
        </Link>

        <span className="text-border/70 hidden sm:inline px-1">|</span>

        <Link
          href="/tasks"
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-all duration-150"
        >
          <span className="font-bold text-foreground tabular-nums text-base">
            {isLoading ? <span className="inline-block w-4 h-4 rounded bg-muted animate-pulse align-middle" /> : draftsToApproveCount}
          </span>
          <span className="text-xs sm:text-sm">drafts to approve</span>
        </Link>

        <span className="text-border/70 hidden sm:inline px-1">|</span>

        <Link
          href="/pipeline"
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-all duration-150"
        >
          <span className="font-bold text-foreground tabular-nums text-base">
            {isLoading ? <span className="inline-block w-4 h-4 rounded bg-muted animate-pulse align-middle" /> : followupsDueCount}
          </span>
          <span className="text-xs sm:text-sm">follow-ups due</span>
        </Link>

        <span className="text-border/70 hidden sm:inline px-1">|</span>

        <Link
          href="/tasks"
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-all duration-150"
        >
          <span className="font-bold text-foreground tabular-nums text-base">
            {isLoading ? <span className="inline-block w-4 h-4 rounded bg-muted animate-pulse align-middle" /> : tasksOverdueCount}
          </span>
          <span className="text-xs sm:text-sm">tasks overdue</span>
        </Link>
      </div>

      {/* Needs Attention Section per UI-UX.md Section 6.2 */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">
            Needs your attention
          </h2>
          {upcomingTasks.length > 0 && (
            <Link
              href="/tasks"
              className="text-xs text-primary hover:underline font-medium"
            >
              View all ({upcomingTasks.length})
            </Link>
          )}
        </div>

        {isLoading ? (
          <div className="divide-y divide-border rounded-xl border border-border bg-card shadow-xs overflow-hidden">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center justify-between p-3.5">
                <div className="flex items-center gap-3">
                  <Skeleton className="w-12 h-5 rounded-full" />
                  <div className="space-y-1">
                    <Skeleton className="w-48 h-3.5" />
                    <Skeleton className="w-32 h-2.5" />
                  </div>
                </div>
                <Skeleton className="w-16 h-3" />
              </div>
            ))}
          </div>
        ) : upcomingTasks.length === 0 ? (
          <div className="p-8 rounded-md bg-card border border-border text-center space-y-2">
            <p className="text-sm text-muted-foreground">
              Nothing needs your attention right now.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border rounded-xl border border-border bg-card shadow-xs overflow-hidden">
            {upcomingTasks.slice(0, 5).map((task) => {
              const chip = getTaskTypeChip(task.task_type);
              const isOverdue =
                task.due_date && new Date(task.due_date) < new Date();

              return (
                <div
                  key={task.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 p-3.5 hover:bg-muted/30 transition-colors text-xs"
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border shrink-0 mt-0.5 sm:mt-0 ${chip.style}`}
                    >
                      {chip.label}
                    </span>

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                        <span className="font-medium text-foreground sm:truncate">
                          {task.title}
                        </span>
                        {task.lead_name &&
                          !task.title.toLowerCase().includes(task.lead_name.toLowerCase()) && (
                            <span className="text-muted-foreground truncate">
                              • {task.lead_name}
                            </span>
                          )}
                      </div>
                      {task.description && (
                        <p className="text-muted-foreground text-[11px] line-clamp-1">
                          {task.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-3 shrink-0 pl-14 sm:pl-2">
                    {task.due_date && (
                      <span
                        className={`flex items-center gap-1 ${
                          isOverdue
                            ? "text-destructive font-semibold"
                            : "text-muted-foreground"
                        }`}
                      >
                        {isOverdue && <AlertCircle className="h-3 w-3" />}
                        {new Date(task.due_date).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                        })}
                      </span>
                    )}

                    {task.lead_id ? (
                      <Link
                        href={`/leads/${task.lead_id}`}
                        className="inline-flex items-center gap-1 text-primary hover:underline font-medium"
                      >
                        <span>Open</span>
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    ) : (
                      <Link
                        href="/tasks"
                        className="text-primary hover:underline font-medium"
                      >
                        View
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Campaigns Section: Recent Campaigns Table or Onboarding state */}
      <section className="space-y-3">
        <div className="flex justify-between items-center">
          <h2 className="text-base font-semibold text-foreground">
            Campaigns
          </h2>
          {campaigns.length > 0 && (
            <Link
              href="/campaigns"
              className="text-xs text-primary hover:underline font-medium"
            >
              View all ({campaigns.length})
            </Link>
          )}
        </div>

        {isLoading ? (
          <div className="divide-y divide-border rounded-xl border border-border bg-card shadow-xs overflow-hidden">
            <div className="h-9 bg-muted/30 px-4 flex items-center justify-between">
              <Skeleton className="w-24 h-3" />
              <Skeleton className="w-16 h-3" />
              <Skeleton className="w-12 h-3" />
            </div>
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 px-4 flex items-center justify-between">
                <Skeleton className="w-36 h-3.5" />
                <Skeleton className="w-16 h-5 rounded-full" />
                <Skeleton className="w-8 h-3.5" />
              </div>
            ))}
          </div>
        ) : campaigns.length === 0 ? (
          /* First-time Onboarding State per UI-UX.md Section 6.2 */
          <div className="p-6 rounded-md bg-card border border-border space-y-4">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-foreground">
                Getting started
              </h3>
              <p className="text-xs text-muted-foreground max-w-2xl leading-relaxed">
                Create your first campaign to start finding local businesses, auditing their websites, and generating verified WhatsApp outreach drafts.
              </p>
            </div>

            <div className="pt-1">
              <Link href="/campaigns/new">
                <Button variant="outline" size="sm" className="text-xs h-8">
                  Create your first campaign <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </div>
        ) : (
          /* Small summary table per UI-UX.md Section 6.2 */
          <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden">
            <div className="w-full max-w-full overflow-x-auto touch-pan-x [-webkit-overflow-scrolling:touch]">
              <table className="w-full min-w-[420px] text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted/70 text-foreground/80 font-semibold h-9">
                  <th className="px-4 py-2 font-medium">Campaign</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 font-medium text-right">Leads</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {campaigns.slice(0, 5).map((camp) => {
                  const status = getStatusBadge(camp.status);
                  return (
                    <tr
                      key={camp.id}
                      onClick={() => router.push(`/campaigns/${camp.id}`)}
                      className="h-10 hover:bg-secondary cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-2 font-medium text-foreground max-w-[200px] truncate">
                        {camp.name}
                      </td>
                      <td className="px-4 py-2 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${status.badgeClass}`}
                        >
                          <span className={`w-1 h-1 rounded-full ${status.dotClass}`} />
                          {status.label}
                        </span>
                      </td>
                      <td className="px-4 py-2 text-right tabular-nums text-foreground">
                        {camp.total_leads_found}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

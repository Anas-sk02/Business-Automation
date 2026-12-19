"use client";

import { useEffect, useState, use, Suspense, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useRealtimeEvent } from "@/components/providers/RealtimeProvider";
import type {
  Campaign,
  ResponseEnvelope,
  CampaignStatus,
  StartDiscoveryResponse,
  DiscoveryStatus,
  CampaignAnalyticsResponse,
  TaskListResponse,
  BatchDraftsResponse,
  OutreachQueueData,
} from "@/types";
import { DiscoveryProgress } from "@/components/campaign/DiscoveryProgress";
import { OutreachQueue } from "@/components/campaign/OutreachQueue";
import { LeadTable } from "@/components/lead/LeadTable";
import { getOutreachToneLabel, getServicePlaybook } from "@/lib/industry-templates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ArrowLeft,
  AlertCircle,
  Play,
  Pause,
  Trash2,
  MoreVertical,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
} from "lucide-react";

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

function CampaignDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const resolvedParams = use(params);
  const campaignId = resolvedParams.id;

  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [batchActionMessage, setBatchActionMessage] = useState<string | null>(null);

  // Delete confirmation dialog state
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [confirmNameInput, setConfirmNameInput] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [tableRefreshKey, setTableRefreshKey] = useState(0);
  const [queueRefreshKey, setQueueRefreshKey] = useState(0);
  const [activeWorkTab, setActiveWorkTab] = useState<"leads" | "queue">("leads");
  const [progressStats, setProgressStats] = useState({
    auditedCount: 0,
    scoredCount: 0,
    draftsGeneratedCount: 0,
    pendingApprovalCount: 0,
  });

  const loadProgressStats = useCallback(async () => {
    const [analyticsRes, tasksRes, queueRes] = await Promise.allSettled([
      api.get<ResponseEnvelope<CampaignAnalyticsResponse>>(`/api/analytics/campaign/${campaignId}`),
      api.get<ResponseEnvelope<TaskListResponse>>("/api/tasks"),
      api.get<ResponseEnvelope<OutreachQueueData>>(`/api/campaigns/${campaignId}/outreach-queue`),
    ]);

    const analyticsKpis =
      analyticsRes.status === "fulfilled" ? analyticsRes.value.data?.kpis : undefined;
    const auditedCount = analyticsKpis?.total_audited ?? 0;
    const sentCount = analyticsKpis?.total_messages_sent ?? 0;
    const qualifiedMin = analyticsKpis?.total_qualified ?? 0;
    const scoredCount = Math.max(analyticsKpis?.total_scored ?? 0, qualifiedMin);

    const taskPendingCount =
      tasksRes.status === "fulfilled"
        ? (tasksRes.value.data?.tasks || []).filter(
            (t) =>
              t.campaign_id === campaignId &&
              t.task_type === "approve_message" &&
              t.status !== "completed"
          ).length
        : 0;

    const queueSummary =
      queueRes.status === "fulfilled" ? queueRes.value.data?.summary : undefined;
    const queuePreSendCount = queueSummary
      ? (queueSummary.draft ?? 0) +
        (queueSummary.pending_approval ?? 0) +
        (queueSummary.approved ?? 0) +
        (queueSummary.queued ?? 0)
      : 0;
    const queueTotalDrafts = queueSummary
      ? queuePreSendCount + (queueSummary.sent ?? 0)
      : sentCount + taskPendingCount;

    setProgressStats({
      auditedCount,
      scoredCount,
      draftsGeneratedCount: Math.max(queueTotalDrafts, sentCount + taskPendingCount),
      pendingApprovalCount: Math.max(queuePreSendCount, taskPendingCount),
    });
  }, [campaignId]);

  const handleRetry = () => {
    setIsLoading(true);
    setLoadError(null);
    setTableRefreshKey((k) => k + 1);
    api.get<ResponseEnvelope<Campaign>>(`/api/campaigns/${campaignId}`)
      .then((response) => {
        setCampaign(response.data);
        loadProgressStats();
      })
      .catch(() => {
        setLoadError("Failed to load campaign. Record not found or unowned.");
      })
      .finally(() => {
        setIsLoading(false);
      });
  };

  useEffect(() => {
    let ignore = false;
    api.get<ResponseEnvelope<Campaign>>(`/api/campaigns/${campaignId}`)
      .then((response) => {
        if (!ignore) {
          setCampaign(response.data);
          setIsLoading(false);
          loadProgressStats();
        }
      })
      .catch(() => {
        if (!ignore) {
          setLoadError("Failed to load campaign. Record not found or unowned.");
          setIsLoading(false);
        }
      });
    return () => {
      ignore = true;
    };
  }, [campaignId, loadProgressStats]);

  // Real-time SSE updates: keep Progress Strip, LeadTable, and OutreachQueue live
  useRealtimeEvent((event) => {
    if (!event.data || event.data.campaign_id !== campaignId) return;
    if (
      event.type === "campaign.progress" ||
      event.type === "whatsapp.message" ||
      event.type === "whatsapp.ack"
    ) {
      loadProgressStats();
      setTableRefreshKey((k) => k + 1);
      setQueueRefreshKey((k) => k + 1);
    }
  });

  const handlePauseResume = async () => {
    if (!campaign) return;
    setActionLoading(true);
    setActionError(null);
    try {
      const isPaused = campaign.status === "paused";
      const actionEndpoint = isPaused
        ? `/api/campaigns/${campaign.id}/resume`
        : `/api/campaigns/${campaign.id}/pause`;

      const response = await api.post<ResponseEnvelope<Campaign>>(actionEndpoint);
      if (response?.data) {
        setCampaign(response.data);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update campaign state.";
      setActionError(msg);
    } finally {
      setActionLoading(false);
    }
  };

  const handleBatchAudit = async () => {
    if (!campaign) return;
    setActionLoading(true);
    setActionError(null);
    setBatchActionMessage(null);
    try {
      const res = await api.post<{ data: { message: string } }>(
        `/api/campaigns/${campaign.id}/start-audit`
      );
      setBatchActionMessage(res?.data?.message || "Batch website audit initiated.");
      setTableRefreshKey((k) => k + 1);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to start batch audit.";
      setActionError(msg);
    } finally {
      setActionLoading(false);
    }
  };

  const handleBatchAnalyze = async () => {
    if (!campaign) return;
    setActionLoading(true);
    setActionError(null);
    setBatchActionMessage(null);
    try {
      const res = await api.post<{ data: { message: string } }>(
        `/api/campaigns/${campaign.id}/analyze`
      );
      setBatchActionMessage(res?.data?.message || "Batch AI analysis initiated.");
      setTableRefreshKey((k) => k + 1);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to start batch analysis.";
      setActionError(msg);
    } finally {
      setActionLoading(false);
    }
  };

  const handleVerifyWhatsApp = async () => {
    if (!campaign) return;
    setActionLoading(true);
    setActionError(null);
    setBatchActionMessage(null);
    try {
      const res = await api.post<ResponseEnvelope<{ checked: number; verified: number; not_registered: number; landlines_flagged: number }>>(
        `/api/campaigns/${campaign.id}/verify-whatsapp`
      );
      setBatchActionMessage(res?.message || "WhatsApp verification finished.");
      setTableRefreshKey((k) => k + 1);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to verify WhatsApp numbers.";
      setActionError(msg);
    } finally {
      setActionLoading(false);
    }
  };

  const handleGenerateDrafts = async () => {
    if (!campaign) return;
    setActionLoading(true);
    setActionError(null);
    setBatchActionMessage(null);
    try {
      const res = await api.post<ResponseEnvelope<BatchDraftsResponse>>(
        `/api/campaigns/${campaign.id}/generate-drafts`,
        { limit: 25 }
      );
      setBatchActionMessage(
        res?.data?.message || "Bulk outreach draft generation initiated."
      );
      setActiveWorkTab("queue");
      setQueueRefreshKey((k) => k + 1);
      loadProgressStats();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to generate bulk drafts.";
      setActionError(msg);
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!campaign) return;
    setIsDeleting(true);
    setActionError(null);
    try {
      await api.delete(`/api/campaigns/${campaign.id}`);
      setIsDeleteDialogOpen(false);
      router.push("/campaigns");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete campaign.";
      setActionError(msg);
      setIsDeleting(false);
    }
  };

  const handleStartDiscovery = async () => {
    if (!campaign) return;
    setActionLoading(true);
    setActionError(null);
    try {
      const res = await api.post<ResponseEnvelope<StartDiscoveryResponse>>(
        `/api/campaigns/${campaign.id}/start-discovery`
      );
      if (res?.data) {
        setCampaign((prev) =>
          prev
            ? {
                ...prev,
                status: "discovering",
                discovery_queries_total: res.data.queries_total,
                discovery_queries_completed: 0,
              }
            : null
        );
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to start discovery process.";
      setActionError(msg);
    } finally {
      setActionLoading(false);
    }
  };

  const handleStatusChange = (statusData: DiscoveryStatus) => {
    setCampaign((prev) => {
      if (!prev) return null;
      if (prev.total_leads_found !== statusData.total_leads_found) {
        setTableRefreshKey((k) => k + 1);
      }
      return {
        ...prev,
        status: statusData.status,
        total_leads_found: statusData.total_leads_found,
        discovery_queries_completed: statusData.discovery_queries_completed,
        discovery_queries_total: statusData.discovery_queries_total,
        spent_amount: statusData.spent_amount,
      };
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div className="space-y-2">
          <div className="h-4 bg-muted rounded w-36 animate-pulse" />
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="h-8 bg-muted rounded w-56 animate-pulse" />
              <div className="h-6 bg-muted rounded-full w-20 animate-pulse" />
            </div>
            <div className="flex items-center gap-2">
              <div className="h-8 bg-muted rounded w-28 animate-pulse" />
              <div className="h-8 bg-muted rounded w-24 animate-pulse" />
            </div>
          </div>
        </div>

        {/* Metric strip skeleton */}
        <div className="p-4 rounded-xl bg-card border border-border shadow-xs grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-1.5">
              <div className="h-3 bg-muted rounded w-20 animate-pulse" />
              <div className="h-6 bg-muted rounded w-28 animate-pulse" />
              <div className="h-2.5 bg-muted/60 rounded w-36 animate-pulse" />
            </div>
          ))}
        </div>

        {/* Table skeleton */}
        <div className="rounded-xl border border-border bg-card shadow-xs overflow-hidden">
          <div className="h-10 bg-muted/40 px-4 flex items-center justify-between">
            <div className="h-4 bg-muted rounded w-32 animate-pulse" />
            <div className="h-8 bg-muted rounded w-48 animate-pulse" />
          </div>
          <div className="divide-y divide-border">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-12 px-4 flex items-center justify-between">
                <div className="h-4 bg-muted rounded w-40 animate-pulse" />
                <div className="h-4 bg-muted rounded w-24 animate-pulse" />
                <div className="h-6 bg-muted rounded-full w-16 animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!campaign || loadError) {
    return (
      <div className="space-y-4">
        <Link
          href="/campaigns"
          className="inline-flex items-center text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="mr-1 h-3.5 w-3.5" />
          Back to campaigns
        </Link>
        <div className="p-6 rounded-md bg-problem-soft border border-problem/30 text-problem space-y-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <span className="font-medium text-sm">{loadError || "Campaign not found"}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleRetry}
            className="border-problem/40 text-problem hover:bg-problem/10 text-xs"
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
            Retry
          </Button>
        </div>
      </div>
    );
  }

  const statusBadge = getStatusBadge(campaign.status);
  const isBudgetSet = campaign.max_budget > 0;
  const budgetRatio = isBudgetSet
    ? Math.min((campaign.spent_amount / campaign.max_budget) * 100, 100)
    : 0;

  return (
    <div className="space-y-8">
      {/* Action Error Banner if Pause/Resume/Delete fails */}
      {actionError && (
        <div className="p-3.5 rounded-md bg-problem-soft border border-problem/30 text-problem flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button
            onClick={() => setActionError(null)}
            className="text-problem font-medium hover:underline ml-2"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Batch Action Success Banner */}
      {batchActionMessage && (
        <div className="p-3.5 rounded-md bg-good-soft border border-good/30 text-good flex items-center justify-between text-xs">
          <span>{batchActionMessage}</span>
          <button
            onClick={() => setBatchActionMessage(null)}
            className="text-good font-medium hover:underline ml-2"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Header: Breadcrumbs + Title + Action Buttons */}
      <div className="space-y-2">
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Link href="/campaigns" className="hover:text-foreground">
            Campaigns
          </Link>
          <span>/</span>
          <span className="text-foreground font-medium truncate max-w-[200px]">
            {campaign.name}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3 min-w-0 max-w-full">
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-foreground break-words [overflow-wrap:anywhere]">
              {campaign.name}
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border shrink-0 ${statusBadge.badgeClass}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${statusBadge.dotClass}`} />
              {statusBadge.label}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Start Discovery action */}
            {(campaign.status === "draft" || campaign.status === "discovery_complete") && (
              <Button
                size="sm"
                disabled={actionLoading}
                onClick={handleStartDiscovery}
                className="h-8 text-xs bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {actionLoading ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Search className="mr-1.5 h-3.5 w-3.5" />
                )}
                {campaign.status === "discovery_complete" ? "Discover more leads" : "Start discovery"}
              </Button>
            )}

            {/* Batch Audit action */}
            {campaign.total_leads_found > 0 && campaign.status !== "discovering" && (
              <Button
                variant="outline"
                size="sm"
                disabled={actionLoading}
                onClick={handleBatchAudit}
                className="h-8 text-xs border-border hover:bg-muted active:scale-[0.98] transition-all"
              >
                {actionLoading ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : null}
                Batch audit
              </Button>
            )}

            {/* Batch Analyze action */}
            {campaign.total_leads_found > 0 && campaign.status !== "discovering" && (
              <Button
                variant="outline"
                size="sm"
                disabled={actionLoading}
                onClick={handleBatchAnalyze}
                className="h-8 text-xs border-border hover:bg-muted active:scale-[0.98] transition-all"
              >
                {actionLoading ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : null}
                Batch analyze
              </Button>
            )}

            {/* Verify WhatsApp Numbers action */}
            {campaign.total_leads_found > 0 && campaign.status !== "discovering" && (
              <Button
                variant="outline"
                size="sm"
                disabled={actionLoading}
                onClick={handleVerifyWhatsApp}
                className="h-8 text-xs border-border hover:bg-muted active:scale-[0.98] transition-all"
              >
                {actionLoading ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : null}
                Verify WhatsApp
              </Button>
            )}

            {/* Generate Drafts Bulk Action */}
            {campaign.total_leads_found > 0 && campaign.status !== "discovering" && (
              <Button
                variant="outline"
                size="sm"
                disabled={actionLoading}
                onClick={handleGenerateDrafts}
                className="h-8 text-xs border-primary/30 text-primary hover:bg-secondary active:scale-[0.98] transition-all"
              >
                {actionLoading ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                )}
                Generate drafts
              </Button>
            )}

            {campaign.status === "discovering" && (
              <Button
                size="sm"
                disabled
                className="h-8 text-xs bg-primary/70 text-primary-foreground cursor-not-allowed"
              >
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                Discovering...
              </Button>
            )}

            {/* Pause / Resume action */}
            {campaign.status === "active" && (
              <Button
                variant="outline"
                size="sm"
                disabled={actionLoading}
                onClick={handlePauseResume}
                className="h-8 text-xs"
              >
                {actionLoading ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Pause className="mr-1.5 h-3.5 w-3.5" />
                )}
                Pause
              </Button>
            )}

            {campaign.status === "paused" && (
              <Button
                variant="outline"
                size="sm"
                disabled={actionLoading}
                onClick={handlePauseResume}
                className="h-8 text-xs text-good border-good/40 hover:bg-good-soft"
              >
                {actionLoading ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="mr-1.5 h-3.5 w-3.5" />
                )}
                Resume
              </Button>
            )}

            {/* Campaign Options Menu */}
            <DropdownMenu>
              <DropdownMenuTrigger
                className="inline-flex items-center justify-center h-8 w-8 rounded-md border border-input text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
                aria-label="Campaign options"
              >
                <MoreVertical className="h-4 w-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuItem
                  onClick={() => setIsDeleteDialogOpen(true)}
                  className="text-xs text-problem focus:text-problem cursor-pointer flex items-center gap-2"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete campaign
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Progress Strip per UI-UX.md Section 6.5 */}
      <section className="p-4 rounded-md bg-card border border-border">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-0 md:divide-x divide-border">
          <div className="space-y-1 md:pr-4">
            <span className="text-xs font-medium text-muted-foreground">
              Discovery
            </span>
            <div className="text-sm font-semibold text-foreground tabular-nums">
              {campaign.total_leads_found} leads found
            </div>
            <div className="text-[11px] text-muted-foreground">
              {campaign.discovery_queries_completed} of {campaign.discovery_queries_total || "—"} queries
            </div>
          </div>

          <div className="space-y-1 md:px-4">
            <span className="text-xs font-medium text-muted-foreground">
              Audit
            </span>
            <div className="text-sm font-semibold text-foreground tabular-nums">
              {progressStats.auditedCount} of {campaign.total_leads_found}
            </div>
            <div className="text-[11px] text-muted-foreground">
              Playwright & Lighthouse
            </div>
          </div>

          <div className="space-y-1 pt-3 border-t border-border md:border-t-0 md:pt-0 md:px-4">
            <span className="text-xs font-medium text-muted-foreground">
              Analysis
            </span>
            <div className="text-sm font-semibold text-foreground tabular-nums">
              {progressStats.scoredCount} scored
            </div>
            <div className="text-[11px] text-muted-foreground">
              Rule-based fit calculation
            </div>
          </div>

          <div className="space-y-1 pt-3 border-t border-border md:border-t-0 md:pt-0 md:pl-4">
            <span className="text-xs font-medium text-muted-foreground">
              Drafts
            </span>
            <div className="text-sm font-semibold text-foreground tabular-nums">
              {progressStats.draftsGeneratedCount} generated
            </div>
            <div className="text-[11px] text-muted-foreground">
              {progressStats.pendingApprovalCount > 0
                ? `${progressStats.pendingApprovalCount} pending human approval`
                : "Pending human approval"}
            </div>
          </div>
        </div>
      </section>

      {/* Target Parameters & Cost Panel */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Campaign Info Card */}
        <div className="md:col-span-2 p-5 rounded-md bg-card border border-border space-y-3">
          <h2 className="text-sm font-semibold text-foreground">
            Campaign parameters
          </h2>
          <div className="grid grid-cols-2 gap-y-3 gap-x-4 text-xs">
            <div>
              <span className="text-muted-foreground block">Industry</span>
              <span className="font-medium text-foreground">
                {campaign.industry_label || campaign.industry}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block">Location</span>
              <span className="font-medium text-foreground">{campaign.location}</span>
            </div>
            <div>
              <span className="text-muted-foreground block">Service offered</span>
              <span className="font-medium text-foreground">
                {campaign.service_offered ||
                  getServicePlaybook(campaign.service_category).label}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block">Outreach language</span>
              <span className="font-medium text-foreground">
                {getOutreachToneLabel(campaign.outreach_tone)}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block">Target leads</span>
              <span className="font-medium text-foreground tabular-nums">
                {campaign.target_leads}
              </span>
            </div>
            {campaign.custom_pitch_goal && (
              <div className="col-span-2 pt-1 border-t border-border/60">
                <span className="text-muted-foreground block">Offer / Question goal</span>
                <span className="font-medium text-foreground">
                  {campaign.custom_pitch_goal}
                </span>
              </div>
            )}
          </div>

          {campaign.keywords && campaign.keywords.length > 0 && (
            <div className="pt-2 border-t border-border flex flex-wrap gap-1.5 items-center">
              <span className="text-xs text-muted-foreground mr-1">Keywords:</span>
              {campaign.keywords.map((kw, i) => (
                <span
                  key={i}
                  className="px-2 py-0.5 rounded text-[11px] bg-secondary text-foreground"
                >
                  {kw}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Cost Panel per UI-UX.md Section 6.5 */}
        <div className="p-5 rounded-md bg-card border border-border space-y-3 flex flex-col justify-between">
          <div className="space-y-2">
            <h2 className="text-sm font-semibold text-foreground">
              Spend vs Budget
            </h2>
            <div className="flex items-baseline justify-between text-xs">
              <span className="text-lg font-semibold text-foreground tabular-nums">
                ₹{campaign.spent_amount || 0}
              </span>
              <span className="text-muted-foreground">
                {isBudgetSet ? `of ₹${campaign.max_budget} limit` : "No budget limit"}
              </span>
            </div>

            {isBudgetSet && (
              <div className="w-full bg-secondary rounded-full h-1.5 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${
                    budgetRatio >= 80 ? "bg-caution" : "bg-primary"
                  }`}
                  style={{ width: `${budgetRatio}%` }}
                />
              </div>
            )}
          </div>

          <p className="text-[11px] text-muted-foreground">
            Tracks Google Places & AI token costs across discovery and analysis.
          </p>
        </div>
      </div>

      {/* Discovery Progress Tracker (Active during & after discovery) */}
      <DiscoveryProgress
        campaignId={campaign.id}
        status={campaign.status}
        initialProgress={{
          discovery_queries_total: campaign.discovery_queries_total,
          discovery_queries_completed: campaign.discovery_queries_completed,
          total_leads_found: campaign.total_leads_found,
          target_leads: campaign.target_leads,
          spent_amount: campaign.spent_amount,
          max_budget: campaign.max_budget,
        }}
        onStatusChange={handleStatusChange}
        onComplete={handleRetry}
      />

      {/* Leads & Outreach Queue Tabs */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-2" role="tablist" aria-label="Campaign workspace views">
            <button
              type="button"
              role="tab"
              aria-selected={activeWorkTab === "leads"}
              onClick={() => setActiveWorkTab("leads")}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                activeWorkTab === "leads"
                  ? "bg-secondary text-foreground border-primary/40"
                  : "bg-card text-muted-foreground border-border hover:text-foreground"
              }`}
            >
              Leads ({campaign.total_leads_found})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeWorkTab === "queue"}
              onClick={() => setActiveWorkTab("queue")}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                activeWorkTab === "queue"
                  ? "bg-secondary text-foreground border-primary/40"
                  : "bg-card text-muted-foreground border-border hover:text-foreground"
              }`}
            >
              Outreach queue
              {progressStats.draftsGeneratedCount > 0
                ? ` (${progressStats.draftsGeneratedCount})`
                : ""}
            </button>
          </div>
          <h2 className="text-sm font-medium text-muted-foreground">
            {activeWorkTab === "leads"
              ? "Leads in this campaign"
              : "Review, approve & send with 20–45s anti-ban pacing"}
          </h2>
        </div>

        {activeWorkTab === "leads" ? (
          <LeadTable
            campaignId={campaign.id}
            totalLeadsCount={campaign.total_leads_found}
            refreshTrigger={tableRefreshKey}
          />
        ) : (
          <OutreachQueue
            campaignId={campaign.id}
            refreshTrigger={queueRefreshKey}
            onQueueMutated={loadProgressStats}
          />
        )}
      </section>

      {/* Delete Campaign Confirmation Dialog per UI-UX.md Section 5.9 */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-foreground">
              Delete campaign
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground pt-1">
              This action cannot be undone. To confirm deletion of{" "}
              <strong className="text-foreground">{campaign.name}</strong>, type the campaign name below:
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-2">
            <Input
              value={confirmNameInput}
              onChange={(e) => setConfirmNameInput(e.target.value)}
              placeholder={campaign.name}
              className="h-9 text-xs"
            />
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              disabled={isDeleting}
              onClick={() => setIsDeleteDialogOpen(false)}
              className="h-8 text-xs"
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              size="sm"
              disabled={confirmNameInput !== campaign.name || isDeleting}
              onClick={handleDelete}
              className="h-8 text-xs"
            >
              {isDeleting ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : null}
              Delete campaign
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function CampaignDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="h-4 bg-muted rounded w-32 animate-pulse" />
          <div className="h-8 bg-muted rounded w-64 animate-pulse" />
          <div className="h-24 bg-card border border-border rounded-md animate-pulse" />
        </div>
      }
    >
      <CampaignDetailContent params={params} />
    </Suspense>
  );
}

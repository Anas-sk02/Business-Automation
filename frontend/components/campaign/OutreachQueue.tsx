"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import type {
  BatchApproveResponse,
  BatchDraftsResponse,
  MessageStatus,
  OutreachQueueData,
  OutreachQueueItem,
  ResponseEnvelope,
  SendApprovedBatchResponse,
} from "@/types";
import { Button } from "@/components/ui/button";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Loader2,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";

interface OutreachQueueProps {
  campaignId: string;
  refreshTrigger?: number;
  onQueueMutated?: () => void;
}

type QueueFilter = "all" | "needs_approval" | "approved" | "sent" | "failed";

function getQueueStatusBadge(status: MessageStatus) {
  switch (status) {
    case "approved":
      return {
        label: "Approved",
        classes: "bg-primary/10 text-primary border-primary/30",
      };
    case "queued":
      return {
        label: "Sending...",
        classes: "bg-caution-soft text-caution border-caution/30",
      };
    case "sent":
    case "delivered":
    case "read":
      return {
        label: status === "read" ? "Read" : status === "delivered" ? "Delivered" : "Sent",
        classes: "bg-good-soft text-good border-good/30",
      };
    case "failed":
      return {
        label: "Failed",
        classes: "bg-problem-soft text-problem border-problem/30",
      };
    case "pending_approval":
      return {
        label: "Pending approval",
        classes: "bg-caution-soft text-caution border-caution/30",
      };
    default:
      return {
        label: "Draft",
        classes: "bg-muted text-muted-foreground border-border",
      };
  }
}

export function OutreachQueue({
  campaignId,
  refreshTrigger = 0,
  onQueueMutated,
}: OutreachQueueProps) {
  const [queueData, setQueueData] = useState<OutreachQueueData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  const [filter, setFilter] = useState<QueueFilter>("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [editingLeadId, setEditingLeadId] = useState<string | null>(null);
  const [editingBody, setEditingBody] = useState("");
  const [savingLeadId, setSavingLeadId] = useState<string | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [isStartingSend, setIsStartingSend] = useState(false);

  const fetchQueue = useCallback(async () => {
    try {
      const res = await api.get<ResponseEnvelope<OutreachQueueData>>(
        `/api/campaigns/${campaignId}/outreach-queue`
      );
      if (res?.data) {
        setQueueData(res.data);
      }
      setErrorMsg(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to load outreach queue.";
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  }, [campaignId]);

  useEffect(() => {
    let ignore = false;
    api
      .get<ResponseEnvelope<OutreachQueueData>>(
        `/api/campaigns/${campaignId}/outreach-queue`
      )
      .then((res) => {
        if (!ignore && res?.data) {
          setQueueData(res.data);
          setErrorMsg(null);
        }
      })
      .catch((err: unknown) => {
        if (!ignore) {
          setErrorMsg(
            err instanceof Error ? err.message : "Failed to load outreach queue."
          );
        }
      })
      .finally(() => {
        if (!ignore) {
          setIsLoading(false);
        }
      });
    return () => {
      ignore = true;
    };
  }, [campaignId, refreshTrigger]);

  // Poll every 3s only while a background draft generation or staggered send batch is active
  const isJobRunning = Boolean(
    queueData?.dispatch_state?.running || queueData?.draft_job_state?.running
  );
  useEffect(() => {
    if (!isJobRunning) return;
    const timer = setInterval(() => {
      fetchQueue();
      onQueueMutated?.();
    }, 3000);
    return () => clearInterval(timer);
  }, [isJobRunning, fetchQueue, onQueueMutated]);

  const items = useMemo(() => queueData?.items || [], [queueData?.items]);
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (filter === "all") return true;
      if (filter === "needs_approval") {
        return item.status === "draft" || item.status === "pending_approval";
      }
      if (filter === "approved") {
        return item.status === "approved" || item.status === "queued";
      }
      if (filter === "sent") {
        return item.status === "sent" || item.status === "delivered" || item.status === "read";
      }
      if (filter === "failed") {
        return item.status === "failed";
      }
      return true;
    });
  }, [items, filter]);

  const approvableVisibleIds = useMemo(
    () =>
      filteredItems
        .filter((i) => i.status === "draft" || i.status === "pending_approval")
        .map((i) => i.message_id),
    [filteredItems]
  );

  const approvedCount = queueData?.summary?.approved ?? 0;
  const needsApprovalCount =
    (queueData?.summary?.draft ?? 0) + (queueData?.summary?.pending_approval ?? 0);
  const sentCount = queueData?.summary?.sent ?? 0;
  const failedCount = queueData?.summary?.failed ?? 0;
  const dispatchState = queueData?.dispatch_state;
  const draftJobState = queueData?.draft_job_state;

  const toggleSelect = (msgId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(msgId)) next.delete(msgId);
      else next.add(msgId);
      return next;
    });
  };

  const toggleSelectAllApprovable = () => {
    const allSelected =
      approvableVisibleIds.length > 0 &&
      approvableVisibleIds.every((id) => selectedIds.has(id));
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(approvableVisibleIds));
    }
  };

  const handleGenerateDrafts = async () => {
    setIsGenerating(true);
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      const res = await api.post<ResponseEnvelope<BatchDraftsResponse>>(
        `/api/campaigns/${campaignId}/generate-drafts`,
        { limit: 25 }
      );
      setNoticeMsg(res?.data?.message || "Bulk draft generation initiated.");
      await fetchQueue();
      onQueueMutated?.();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to generate bulk drafts.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleStartEdit = (item: OutreachQueueItem) => {
    setEditingLeadId(item.lead_id);
    setEditingBody(item.message_body);
  };

  const handleSaveEdit = async (item: OutreachQueueItem, approveAfterSave = false) => {
    if (!editingBody.trim()) return;
    setSavingLeadId(item.lead_id);
    setErrorMsg(null);
    try {
      await api.put(`/api/leads/${item.lead_id}/whatsapp/draft`, {
        message_body: editingBody.trim(),
        status: approveAfterSave ? "approved" : item.status,
      });
      setEditingLeadId(null);
      await fetchQueue();
      onQueueMutated?.();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to save draft.");
    } finally {
      setSavingLeadId(null);
    }
  };

  const handleApproveSingle = async (item: OutreachQueueItem) => {
    setSavingLeadId(item.lead_id);
    setErrorMsg(null);
    try {
      await api.post<ResponseEnvelope<BatchApproveResponse>>(
        `/api/campaigns/${campaignId}/outreach-queue/approve`,
        { message_ids: [item.message_id] }
      );
      await fetchQueue();
      onQueueMutated?.();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to approve draft.");
    } finally {
      setSavingLeadId(null);
    }
  };

  const handleApproveSelected = async () => {
    const idsToApprove =
      selectedIds.size > 0 ? Array.from(selectedIds) : approvableVisibleIds;
    if (idsToApprove.length === 0) return;

    setIsApproving(true);
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      const res = await api.post<ResponseEnvelope<BatchApproveResponse>>(
        `/api/campaigns/${campaignId}/outreach-queue/approve`,
        { message_ids: idsToApprove }
      );
      setNoticeMsg(res?.data?.message || `Approved ${idsToApprove.length} draft(s).`);
      setSelectedIds(new Set());
      await fetchQueue();
      onQueueMutated?.();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to approve selected drafts.");
    } finally {
      setIsApproving(false);
    }
  };

  const handleStartStaggeredSend = async () => {
    setIsStartingSend(true);
    setErrorMsg(null);
    setNoticeMsg(null);
    try {
      const res = await api.post<ResponseEnvelope<SendApprovedBatchResponse>>(
        `/api/campaigns/${campaignId}/send-approved`,
        {}
      );
      setNoticeMsg(
        res?.data?.message || "Staggered WhatsApp outreach started (20-45s anti-ban delay)."
      );
      await fetchQueue();
      onQueueMutated?.();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to start staggered dispatch.");
    } finally {
      setIsStartingSend(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 rounded-md bg-card border border-border space-y-3">
        <div className="h-5 w-48 bg-muted rounded animate-pulse" />
        <div className="h-16 bg-muted/60 rounded animate-pulse" />
        <div className="h-16 bg-muted/60 rounded animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {errorMsg && (
        <div className="p-3 rounded-md bg-problem-soft border border-problem/30 text-problem text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="font-medium hover:underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {noticeMsg && (
        <div className="p-3 rounded-md bg-good-soft border border-good/30 text-good text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{noticeMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setNoticeMsg(null)}
            className="font-medium hover:underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Live Job Progress Banners */}
      {draftJobState?.running && (
        <div className="p-3.5 rounded-md bg-secondary border border-primary/30 text-foreground text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-primary shrink-0" />
            <span>
              Generating AI outreach drafts:{" "}
              <strong className="tabular-nums">
                {draftJobState.generated_count} / {draftJobState.total_requested}
              </strong>
              {draftJobState.failed_count > 0
                ? ` (${draftJobState.failed_count} skipped)`
                : ""}
            </span>
          </div>
          <span className="text-[11px] text-muted-foreground">Auto-updating...</span>
        </div>
      )}

      {dispatchState?.running && (
        <div className="p-3.5 rounded-md bg-caution-soft border border-caution/30 text-caution text-xs flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin shrink-0" />
            <span>
              Anti-ban staggered send active:{" "}
              <strong className="tabular-nums">
                {dispatchState.sent_count} sent
              </strong>{" "}
              of{" "}
              <strong className="tabular-nums">{dispatchState.total_queued}</strong>
              {dispatchState.current_lead_name
                ? ` • Current: ${dispatchState.current_lead_name}`
                : ""}
            </span>
          </div>
          <span className="text-[11px] inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            20–45s safe gap between sends
          </span>
        </div>
      )}

      {!dispatchState?.running && dispatchState?.stop_reason && (
        <div className="p-3 rounded-md bg-caution-soft border border-caution/30 text-caution text-xs flex items-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>Dispatch stopped: {dispatchState.stop_reason}</span>
        </div>
      )}

      {/* Action Toolbar */}
      <div className="p-4 rounded-md bg-card border border-border flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={
              isGenerating ||
              Boolean(draftJobState?.running) ||
              (queueData?.eligible_for_drafts_count ?? 0) === 0
            }
            onClick={handleGenerateDrafts}
            className="h-9 text-xs"
          >
            {isGenerating || draftJobState?.running ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
            )}
            Generate drafts
            {(queueData?.eligible_for_drafts_count ?? 0) > 0
              ? ` (${queueData?.eligible_for_drafts_count} ready)`
              : ""}
          </Button>

          {approvableVisibleIds.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              disabled={isApproving}
              onClick={handleApproveSelected}
              className="h-9 text-xs"
            >
              {isApproving ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <Check className="mr-1.5 h-3.5 w-3.5" />
              )}
              {selectedIds.size > 0
                ? `Approve selected (${selectedIds.size})`
                : `Approve all drafts (${approvableVisibleIds.length})`}
            </Button>
          )}

          <Button
            size="sm"
            disabled={
              isStartingSend ||
              Boolean(dispatchState?.running) ||
              approvedCount === 0 ||
              Boolean(dispatchState?.quiet_hours_active)
            }
            onClick={handleStartStaggeredSend}
            className="h-9 text-xs bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {isStartingSend || dispatchState?.running ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="mr-1.5 h-3.5 w-3.5" />
            )}
            Send approved ({approvedCount})
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-border bg-muted/30 tabular-nums">
            <ShieldCheck className="h-3.5 w-3.5 text-good" />
            Daily quota:{" "}
            <strong className="text-foreground">
              {dispatchState?.daily_sent_count ?? 0} / {dispatchState?.daily_send_limit ?? 50}
            </strong>
          </span>
          {dispatchState?.quiet_hours_active && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-caution/30 bg-caution-soft text-caution">
              <Clock className="h-3.5 w-3.5" />
              Quiet hours active
            </span>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "all", label: `All (${items.length})` },
              { id: "needs_approval", label: `Needs approval (${needsApprovalCount})` },
              { id: "approved", label: `Approved (${approvedCount})` },
              { id: "sent", label: `Sent (${sentCount})` },
              { id: "failed", label: `Failed (${failedCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                filter === tab.id
                  ? "bg-secondary text-foreground border-primary/40"
                  : "bg-card text-muted-foreground border-border hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {approvableVisibleIds.length > 0 && (
          <button
            type="button"
            onClick={toggleSelectAllApprovable}
            className="text-xs text-primary hover:underline font-medium"
          >
            {approvableVisibleIds.every((id) => selectedIds.has(id))
              ? "Clear selection"
              : `Select all ${approvableVisibleIds.length} unapproved`}
          </button>
        )}
      </div>

      {/* Empty State */}
      {filteredItems.length === 0 ? (
        <div className="p-8 rounded-md bg-card border border-border text-center space-y-2">
          <MessageSquare className="h-7 w-7 text-muted-foreground mx-auto" />
          <p className="text-sm font-medium text-foreground">
            {items.length === 0
              ? "No outreach drafts in queue yet"
              : "No messages match this filter"}
          </p>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            {items.length === 0
              ? "Click Generate drafts above to create personalized WhatsApp pitches for your reachable leads in one click."
              : "Switch tabs above to inspect approved or sent outreach."}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => {
            const badge = getQueueStatusBadge(item.status);
            const isEditable =
              item.status === "draft" ||
              item.status === "pending_approval" ||
              item.status === "approved";
            const isEditing = editingLeadId === item.lead_id;
            const isSaving = savingLeadId === item.lead_id;

            return (
              <div
                key={item.message_id}
                className="p-4 rounded-md bg-card border border-border space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    {isEditable && item.status !== "approved" && (
                      <input
                        type="checkbox"
                        aria-label={`Select ${item.business_name}`}
                        checked={selectedIds.has(item.message_id)}
                        onChange={() => toggleSelect(item.message_id)}
                        className="mt-1 h-4 w-4 rounded border-border accent-primary shrink-0"
                      />
                    )}
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/leads/${item.lead_id}`}
                          className="text-sm font-semibold text-foreground hover:text-primary transition-colors"
                        >
                          {item.business_name}
                        </Link>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${badge.classes}`}
                        >
                          {badge.label}
                        </span>
                        {item.whatsapp_status === "verified" && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border border-good/30 bg-good-soft text-good">
                            WhatsApp verified
                          </span>
                        )}
                        {item.fit_score !== null && item.fit_score !== undefined && (
                          <span className="text-[11px] text-muted-foreground tabular-nums">
                            Fit: {item.fit_score}/100
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-3">
                        <span>{item.phone || "No phone"}</span>
                        {item.pitch_angle && (
                          <span className="truncate max-w-lg">
                            Angle: {item.pitch_angle}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {isEditable && !isEditing && (
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={isSaving}
                        onClick={() => handleStartEdit(item)}
                        className="h-8 text-xs"
                      >
                        <Edit3 className="mr-1 h-3.5 w-3.5" />
                        Edit
                      </Button>
                      {item.status !== "approved" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isSaving}
                          onClick={() => handleApproveSingle(item)}
                          className="h-8 text-xs"
                        >
                          {isSaving ? (
                            <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="mr-1 h-3.5 w-3.5" />
                          )}
                          Approve
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                {isEditing ? (
                  <div className="space-y-2">
                    <textarea
                      rows={4}
                      value={editingBody}
                      onChange={(e) => setEditingBody(e.target.value)}
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-muted-foreground">
                        Mandatory opt-out line (&quot;Reply STOP to opt out&quot;) is automatically preserved.
                      </span>
                      <div className="flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={isSaving}
                          onClick={() => setEditingLeadId(null)}
                          className="h-8 text-xs"
                        >
                          <X className="mr-1 h-3.5 w-3.5" />
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isSaving || !editingBody.trim()}
                          onClick={() => handleSaveEdit(item, false)}
                          className="h-8 text-xs"
                        >
                          Save draft
                        </Button>
                        <Button
                          size="sm"
                          disabled={isSaving || !editingBody.trim()}
                          onClick={() => handleSaveEdit(item, true)}
                          className="h-8 text-xs"
                        >
                          {isSaving ? (
                            <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Check className="mr-1 h-3.5 w-3.5" />
                          )}
                          Save & approve
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 rounded-md bg-muted/30 border border-border/60 text-xs text-foreground whitespace-pre-wrap leading-relaxed">
                    {item.message_body}
                  </div>
                )}

                {item.error_message && (
                  <div className="text-[11px] text-problem">
                    Error: {item.error_message}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

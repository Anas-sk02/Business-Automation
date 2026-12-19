"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/api";
import { useRealtimeEvent } from "@/components/providers/RealtimeProvider";
import { WhatsAppChat, getClassificationChip } from "@/components/whatsapp/WhatsAppChat";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type {
  InboxConversationItem,
  ResponseEnvelope,
  WhatsAppInboxData,
} from "@/types";
import {
  AlertCircle,
  ArrowLeft,
  ExternalLink,
  Inbox as InboxIcon,
  MessageSquare,
  RefreshCw,
  Search,
  Sparkles,
} from "lucide-react";

type InboxFilter = "all" | "needs_reply" | "interested" | "drafts";

function formatShortTime(isoString?: string | null): string {
  if (!isoString) return "";
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return "";
  const now = new Date();
  const isToday =
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear();
  if (isToday) {
    return d.toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: "Asia/Kolkata",
    });
  }
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

export default function InboxPage() {
  const [inboxData, setInboxData] = useState<WhatsAppInboxData>({
    conversations: [],
    counts: { all: 0, needs_reply: 0, interested: 0, drafts: 0 },
  });
  const [filter, setFilter] = useState<InboxFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [updatingStage, setUpdatingStage] = useState(false);

  const loadInbox = useCallback(async (activeFilter: InboxFilter, query: string) => {
    try {
      const res = await api.get<ResponseEnvelope<WhatsAppInboxData>>(
        "/api/whatsapp/inbox",
        {
          filter: activeFilter,
          search: query.trim() || undefined,
        }
      );
      if (res?.data) {
        setInboxData(res.data);
        setSelectedLeadId((prev) => {
          if (prev && res.data.conversations.some((c) => c.lead_id === prev)) {
            return prev;
          }
          return res.data.conversations[0]?.lead_id ?? null;
        });
      }
      setErrorMsg(null);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to load WhatsApp inbox."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    let ignore = false;
    api
      .get<ResponseEnvelope<WhatsAppInboxData>>("/api/whatsapp/inbox", {
        filter,
        search: debouncedSearch.trim() || undefined,
      })
      .then((res) => {
        if (!ignore && res?.data) {
          setInboxData(res.data);
          setSelectedLeadId((prev) => {
            if (prev && res.data.conversations.some((c) => c.lead_id === prev)) {
              return prev;
            }
            return res.data.conversations[0]?.lead_id ?? null;
          });
          setErrorMsg(null);
        }
      })
      .catch((err: unknown) => {
        if (!ignore) {
          setErrorMsg(
            err instanceof Error ? err.message : "Failed to load WhatsApp inbox."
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
  }, [filter, debouncedSearch]);

  // Live SSE updates: refresh conversation list when inbound/outbound messages or acks arrive
  useRealtimeEvent((event) => {
    if (
      event.type === "whatsapp.message" ||
      event.type === "whatsapp.ack"
    ) {
      loadInbox(filter, debouncedSearch);
    }
  });

  const selectedConversation: InboxConversationItem | null = useMemo(
    () =>
      inboxData.conversations.find((c) => c.lead_id === selectedLeadId) || null,
    [inboxData.conversations, selectedLeadId]
  );

  const handleQuickStageUpdate = async (
    newStage: "meeting_scheduled" | "won" | "not_interested"
  ) => {
    if (!selectedConversation) return;
    setUpdatingStage(true);
    try {
      await api.put(`/api/leads/${selectedConversation.lead_id}/stage`, {
        stage: newStage,
      });
      await loadInbox(filter, debouncedSearch);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to update lead stage."
      );
    } finally {
      setUpdatingStage(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Inbox
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Live WhatsApp conversations and prospect replies across all campaigns
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => loadInbox(filter, searchQuery)}
          className="h-9 text-xs self-start sm:self-auto"
        >
          <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
          Refresh inbox
        </Button>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-md bg-problem-soft border border-problem/30 text-problem text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => loadInbox(filter, searchQuery)}
            className="h-8 text-xs border-problem/40 text-problem hover:bg-problem/10"
          >
            Try Again
          </Button>
        </div>
      )}

      {/* Split Pane Layout (Master-detail switcher on mobile, side-by-side on lg+) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Pane: Search, Filters & Conversation List */}
        <section
          aria-label="WhatsApp conversations"
          className={`lg:col-span-5 xl:col-span-4 rounded-lg border border-border bg-card overflow-hidden flex-col ${
            mobileShowThread && selectedConversation ? "hidden lg:flex" : "flex"
          }`}
        >
          <div className="p-3.5 border-b border-border space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                id="inbox-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search business, phone, campaign..."
                aria-label="Search conversations"
                className="pl-9 h-9 text-xs"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: "all", label: `All (${inboxData.counts.all})` },
                  { id: "needs_reply", label: `Needs reply (${inboxData.counts.needs_reply})` },
                  { id: "interested", label: `Interested (${inboxData.counts.interested})` },
                  { id: "drafts", label: `Drafts (${inboxData.counts.drafts})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                    filter === tab.id
                      ? "bg-secondary text-foreground border-primary/40"
                      : "bg-card text-muted-foreground border-border hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-border max-h-[calc(100dvh-18rem)] lg:max-h-[560px] overflow-y-auto">
            {isLoading ? (
              <div className="p-4 space-y-3">
                <div className="h-14 rounded bg-muted animate-pulse" />
                <div className="h-14 rounded bg-muted animate-pulse" />
                <div className="h-14 rounded bg-muted animate-pulse" />
              </div>
            ) : inboxData.conversations.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <InboxIcon className="h-7 w-7 text-muted-foreground mx-auto" />
                <p className="text-sm font-medium text-foreground">
                  No WhatsApp chats yet
                </p>
                <p className="text-xs text-muted-foreground">
                  Generate outreach drafts or send your first WhatsApp messages from a campaign to see live chats here.
                </p>
              </div>
            ) : (
              inboxData.conversations.map((conv) => {
                const isSelected = conv.lead_id === selectedLeadId;
                const chip = getClassificationChip(conv.reply_classification);
                return (
                  <button
                    key={conv.lead_id}
                    type="button"
                    onClick={() => {
                      setSelectedLeadId(conv.lead_id);
                      setMobileShowThread(true);
                    }}
                    className={`w-full text-left p-3.5 transition-colors hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      isSelected ? "bg-secondary/70 border-l-2 border-l-primary" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-foreground truncate">
                        {conv.business_name}
                      </span>
                      <span className="text-[11px] text-muted-foreground shrink-0 tabular-nums">
                        {formatShortTime(conv.last_message_at)}
                      </span>
                    </div>

                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-muted-foreground truncate max-w-[150px]">
                        {conv.campaign_name}
                      </span>
                      {conv.needs_reply && !conv.is_suppressed && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium bg-caution-soft text-caution border border-caution/30">
                          Needs reply
                        </span>
                      )}
                      {chip && (
                        <span
                          className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-[10px] font-medium border ${chip.badgeClass}`}
                        >
                          {chip.label}
                        </span>
                      )}
                    </div>

                    <p className="mt-1.5 text-xs text-muted-foreground line-clamp-2">
                      {conv.last_message_direction === "outbound" ? "You: " : ""}
                      {conv.last_message_body}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Right Pane: Active Thread & Quick Stage Controls */}
        <section
          aria-label="Conversation thread"
          className={`lg:col-span-7 xl:col-span-8 rounded-lg border border-border bg-card p-3.5 sm:p-5 min-h-[420px] lg:min-h-[500px] ${
            mobileShowThread && selectedConversation ? "block" : "hidden lg:block"
          }`}
        >
          {selectedConversation ? (
            <div className="space-y-4">
              <div className="lg:hidden pb-2 border-b border-border/60">
                <button
                  type="button"
                  onClick={() => setMobileShowThread(false)}
                  className="inline-flex items-center gap-1.5 min-h-10 px-2 -ml-2 text-xs font-medium text-primary hover:underline"
                >
                  <ArrowLeft className="h-4 w-4" />
                  All conversations
                </button>
              </div>
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-foreground">
                      {selectedConversation.business_name}
                    </h2>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border border-border bg-muted/40 text-foreground capitalize">
                      {selectedConversation.pipeline_stage.replace(/_/g, " ")}
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-3">
                    <span>{selectedConversation.phone || "No phone"}</span>
                    <span>•</span>
                    <span>{selectedConversation.campaign_name}</span>
                    <Link
                      href={`/leads/${selectedConversation.lead_id}`}
                      className="inline-flex items-center gap-1 text-primary hover:underline font-medium"
                    >
                      Lead profile <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                </div>

                {!selectedConversation.is_suppressed && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={updatingStage}
                      onClick={() => handleQuickStageUpdate("meeting_scheduled")}
                      className="h-8 text-xs border-good/40 text-good hover:bg-good-soft"
                    >
                      Meeting scheduled
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={updatingStage}
                      onClick={() => handleQuickStageUpdate("won")}
                      className="h-8 text-xs border-primary/40 text-primary hover:bg-secondary"
                    >
                      <Sparkles className="mr-1 h-3 w-3" />
                      Mark Won
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={updatingStage}
                      onClick={() => handleQuickStageUpdate("not_interested")}
                      className="h-8 text-xs text-muted-foreground"
                    >
                      Not interested
                    </Button>
                  </div>
                )}
              </div>

              <WhatsAppChat
                leadId={selectedConversation.lead_id}
                leadName={selectedConversation.business_name}
                recipientPhone={selectedConversation.phone}
                isSuppressed={selectedConversation.is_suppressed}
                suppressionReason={selectedConversation.suppression_reason}
                pipelineStage={selectedConversation.pipeline_stage}
                onStageChange={() => loadInbox(filter, searchQuery)}
              />
            </div>
          ) : (
            <div className="h-[420px] flex flex-col items-center justify-center text-center space-y-2">
              <MessageSquare className="h-8 w-8 text-muted-foreground/70" />
              <p className="text-sm font-medium text-foreground">
                Select a conversation to view messages
              </p>
              <p className="text-xs text-muted-foreground max-w-sm">
                Incoming prospect replies, delivery receipts, and AI drafts update live here without refreshing the page.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import type { ResponseEnvelope, WhatsAppSessionStatus } from "@/types";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { MessageSquareQuote, Search, CheckCircle2 } from "lucide-react";

interface OutreachPlaybook {
  id: string;
  name: string;
  purpose: string;
  category: "marketing" | "utility";
  trigger: string;
}

const BUILTIN_PLAYBOOKS: OutreachPlaybook[] = [
  {
    id: "tmpl_initial_pitch",
    name: "initial_outreach_pitch",
    purpose: "First contact pitch citing specific website audit evidence and estimated revenue opportunity",
    category: "marketing",
    trigger: "Qualified lead (initial outreach)",
  },
  {
    id: "tmpl_followup_1",
    name: "gentle_followup_reminder",
    purpose: "First follow-up sent 3 days after initial message referencing specific audit findings",
    category: "marketing",
    trigger: "Follow-up #1 (Day 3)",
  },
  {
    id: "tmpl_followup_2",
    name: "value_add_mockup_offer",
    purpose: "Second follow-up offering a complimentary mobile-friendly mockup or audit breakdown",
    category: "marketing",
    trigger: "Follow-up #2 (Day 7)",
  },
  {
    id: "tmpl_reengage",
    name: "quarterly_reengagement",
    purpose: "Reconnecting with leads after 90 days with updated performance benchmark report",
    category: "marketing",
    trigger: "Manual re-engagement",
  },
  {
    id: "tmpl_quick_audit",
    name: "free_audit_summary",
    purpose: "Concise 3-bullet Lighthouse speed and mobile viewport scorecard",
    category: "utility",
    trigger: "Audit summary share",
  },
];

export default function TemplatesPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [provider, setProvider] = useState<string>("waha");

  useEffect(() => {
    let ignore = false;
    api
      .get<ResponseEnvelope<WhatsAppSessionStatus>>("/api/whatsapp/session/status")
      .then((res) => {
        if (!ignore && res?.data?.provider) {
          setProvider(res.data.provider);
        }
      })
      .catch(() => {
        // Default to WAHA reference copy if session status is unreachable
      });
    return () => {
      ignore = true;
    };
  }, []);

  const isTwilio = provider === "twilio";

  const filteredTemplates = BUILTIN_PLAYBOOKS.filter((t) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      t.name.toLowerCase().includes(q) ||
      t.purpose.toLowerCase().includes(q) ||
      t.trigger.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Templates
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Built-in AI outreach playbooks and WhatsApp messaging guidelines
        </p>
      </div>

      {/* Honest Provider-Aware Outreach Reference Note */}
      <div className="p-4 rounded-md border border-border bg-card space-y-2">
        <div className="flex items-start gap-3">
          <MessageSquareQuote className="w-4 h-4 text-primary shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <p className="font-semibold text-foreground">
              {isTwilio
                ? "Twilio active: conversation-starting messages outside 24h require a Meta-approved template."
                : "WAHA active: personalized AI drafts send directly through your linked WhatsApp without Meta template approval."}
            </p>
            <p className="text-muted-foreground leading-relaxed">
              These read-only playbooks guide how SignalForge AI structures outreach drafts from verified website audit evidence. Every generated draft still requires your explicit review and approval before sending.
            </p>
          </div>
        </div>
      </div>

      {/* Built-in Playbooks Table */}
      <Card className="border border-border">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base font-semibold text-foreground">
                Built-in Outreach Playbooks
              </CardTitle>
              <CardDescription className="text-xs text-muted-foreground mt-0.5">
                Read-only system playbooks used during AI draft and follow-up generation
              </CardDescription>
            </div>

            {/* Search */}
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter templates..."
                className="pl-8 h-8 text-xs"
              />
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="w-full max-w-full border border-border rounded-md overflow-x-auto touch-pan-x [-webkit-overflow-scrolling:touch]" tabIndex={0} role="region" aria-label="Built-in outreach playbooks">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead className="bg-muted/70 border-b border-border">
                <tr className="text-foreground/80 font-semibold">
                  <th className="py-2.5 px-4">Playbook Name</th>
                  <th className="py-2.5 px-4">Purpose</th>
                  <th className="py-2.5 px-4">Trigger</th>
                  <th className="py-2.5 px-4">Category</th>
                  <th className="py-2.5 px-4 text-right">Availability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 text-foreground">
                {filteredTemplates.map((template) => (
                  <tr key={template.id} className="hover:bg-muted/20">
                    <td className="py-2.5 px-4 font-mono font-medium text-foreground">
                      {template.name}
                    </td>
                    <td className="py-2.5 px-4 text-muted-foreground max-w-sm">
                      {template.purpose}
                    </td>
                    <td className="py-2.5 px-4 text-muted-foreground whitespace-nowrap">
                      {template.trigger}
                    </td>
                    <td className="py-2.5 px-4 capitalize text-muted-foreground">
                      {template.category}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <Badge variant="outline" className="border-good/40 bg-good-soft text-good gap-1 text-[11px] font-medium">
                        <CheckCircle2 className="w-3 h-3" />
                        Built-in
                      </Badge>
                    </td>
                  </tr>
                ))}
                {filteredTemplates.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-xs text-muted-foreground">
                      No templates match your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

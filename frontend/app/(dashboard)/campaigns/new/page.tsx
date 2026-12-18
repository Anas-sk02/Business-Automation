"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import {
  INDUSTRY_TEMPLATES,
  STANDARD_OPPORTUNITY_SIGNALS,
  SERVICE_PLAYBOOKS,
  OUTREACH_TONES,
  getIndustryTemplate,
  getServicePlaybook,
} from "@/lib/industry-templates";
import type {
  CreateCampaignInput,
  ResponseEnvelope,
  Campaign,
  ServiceCategory,
  OutreachTone,
} from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Bot,
  Building2,
  CheckCircle2,
  Globe,
  Languages,
  Loader2,
  MapPin,
  Megaphone,
  Palette,
  Share2,
  Sparkles,
  Star,
  Video,
} from "lucide-react";

const RATING_OPTIONS = [
  { value: "0", label: "Any rating (0.0+)", hint: "Include all rated & new listings" },
  { value: "3", label: "3.0 stars and above", hint: "Filter out poorly rated listings" },
  { value: "3.5", label: "3.5 stars and above", hint: "Established local businesses" },
  { value: "4", label: "4.0 stars and above", hint: "Strong reputation businesses" },
  { value: "4.5", label: "4.5 stars and above", hint: "Top-rated local leaders" },
] as const;

const INDUSTRY_GROUPS: Array<{ label: string; ids: string[] }> = [
  { label: "Education & Healthcare", ids: ["coaching_institutes", "schools", "clinics", "pharmacies"] },
  { label: "Food, Hospitality & Wellness", ids: ["restaurants", "hotels", "gyms", "salons"] },
  { label: "Retail & Trade", ids: ["electronics", "clothing", "supermarkets", "auto_dealers", "manufacturers"] },
  { label: "Professional Services & Custom", ids: ["real_estate", "repair_services", "legal_consulting", "photography", "finance_insurance", "custom"] },
];

function getPlaybookIcon(id: ServiceCategory) {
  switch (id) {
    case "website_build":
      return <Globe className="h-4 w-4 text-primary shrink-0" />;
    case "performance_ads":
      return <Megaphone className="h-4 w-4 text-primary shrink-0" />;
    case "creative_design":
      return <Palette className="h-4 w-4 text-primary shrink-0" />;
    case "video_reels":
      return <Video className="h-4 w-4 text-primary shrink-0" />;
    case "social_media":
      return <Share2 className="h-4 w-4 text-primary shrink-0" />;
    case "gmb_growth":
      return <MapPin className="h-4 w-4 text-primary shrink-0" />;
    case "automation_chatbot":
      return <Bot className="h-4 w-4 text-primary shrink-0" />;
    case "custom_outreach":
    default:
      return <Sparkles className="h-4 w-4 text-primary shrink-0" />;
  }
}

function getToneBadgeText(tone: OutreachTone): string {
  switch (tone) {
    case "friendly_hinglish":
      return "Hinglish";
    case "hindi":
      return "Hindi";
    case "conversational_english":
    default:
      return "English";
  }
}

export default function NewCampaignPage() {
  const router = useRouter();

  // Form State
  const [name, setName] = useState("");
  const [selectedIndustryId, setSelectedIndustryId] = useState("coaching_institutes");
  const [customIndustryLabel, setCustomIndustryLabel] = useState("");
  const [location, setLocation] = useState("");
  const [keywordsInput, setKeywordsInput] = useState("");
  const [targetLeads, setTargetLeads] = useState<number>(50);
  const [minRating, setMinRating] = useState<number>(0.0);

  const [serviceCategory, setServiceCategory] = useState<ServiceCategory>("website_build");
  const [serviceOffered, setServiceOffered] = useState("Website Development");
  const [customService, setCustomService] = useState("");
  const [customPitchGoal, setCustomPitchGoal] = useState("");
  const [outreachTone, setOutreachTone] = useState<OutreachTone>("conversational_english");

  const [selectedSignals, setSelectedSignals] = useState<string[]>([
    "no_website",
    "mobile_issues",
    "missing_form",
    "missing_whatsapp",
  ]);

  const [followupGapDays, setFollowupGapDays] = useState<number>(3);
  const [maxFollowups, setMaxFollowups] = useState<number>(3);
  const [whatsappOnly, setWhatsappOnly] = useState<boolean>(true);
  const [quietHoursStart, setQuietHoursStart] = useState("21:00");
  const [quietHoursEnd, setQuietHoursEnd] = useState("09:00");
  const [maxBudget, setMaxBudget] = useState<string>("0");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const currentTemplate = getIndustryTemplate(selectedIndustryId);
  const isCustomIndustry = selectedIndustryId === "custom";

  const handleSignalToggle = (signalId: string) => {
    setSelectedSignals((prev) =>
      prev.includes(signalId)
        ? prev.filter((id) => id !== signalId)
        : [...prev, signalId]
    );
  };

  const handleIndustryChange = (newId: string) => {
    setSelectedIndustryId(newId);
    const template = getIndustryTemplate(newId);
    if (newId !== "custom" && template.defaultKeywords.length > 0) {
      setKeywordsInput(template.defaultKeywords.join(", "));
    }
  };

  const handleSubmit = async (startDiscoveryImmediately: boolean) => {
    setErrorMessage(null);

    // Validation
    if (!name.trim()) {
      setErrorMessage("Please enter a campaign name.");
      return;
    }
    if (!location.trim()) {
      setErrorMessage("Please enter a city or target area.");
      return;
    }
    if (isCustomIndustry && !customIndustryLabel.trim()) {
      setErrorMessage("Please type your custom industry label.");
      return;
    }

    const industryLabel = isCustomIndustry
      ? customIndustryLabel.trim()
      : currentTemplate.label;

    const parsedBudget = parseFloat(maxBudget) || 0;
    if (parsedBudget < 0) {
      setErrorMessage("Maximum budget cannot be negative.");
      return;
    }

    const parsedTargetLeads = Number(targetLeads) || 50;
    if (parsedTargetLeads < 1 || parsedTargetLeads > 500) {
      setErrorMessage("Target leads must be between 1 and 500.");
      return;
    }

    const parsedFollowupGap = Number(followupGapDays) || 3;
    if (parsedFollowupGap < 1 || parsedFollowupGap > 30) {
      setErrorMessage("Follow-up gap must be between 1 and 30 days.");
      return;
    }

    const parsedMaxFollowups = Number(maxFollowups) || 0;
    if (parsedMaxFollowups < 0 || parsedMaxFollowups > 5) {
      setErrorMessage("Maximum follow-ups must be between 0 and 5.");
      return;
    }

    const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;
    if (quietHoursStart && !timeRegex.test(quietHoursStart)) {
      setErrorMessage("Quiet hours start must be in HH:MM format.");
      return;
    }
    if (quietHoursEnd && !timeRegex.test(quietHoursEnd)) {
      setErrorMessage("Quiet hours end must be in HH:MM format.");
      return;
    }

    const parsedKeywords = keywordsInput
      .split(/[,;\n]+/)
      .map((k) => k.trim())
      .filter((k) => k.length > 0);

    const effectiveService =
      serviceCategory === "custom_outreach" && customService.trim()
        ? customService.trim()
        : serviceOffered;

    const payload: CreateCampaignInput = {
      name: name.trim(),
      industry: selectedIndustryId,
      industry_label: industryLabel,
      location: location.trim(),
      keywords: parsedKeywords,
      target_leads: parsedTargetLeads,
      min_rating: Number(minRating) || 0.0,
      service_offered: effectiveService,
      service_category: serviceCategory,
      custom_pitch_goal: customPitchGoal.trim(),
      outreach_tone: outreachTone,
      signals: selectedSignals,
      whatsapp_settings: {
        auto_send_after_approval: false,
        followup_gap_days: parsedFollowupGap,
        max_followups: parsedMaxFollowups,
        whatsapp_only: whatsappOnly,
        service_category: serviceCategory,
        custom_pitch_goal: customPitchGoal.trim(),
        outreach_tone: outreachTone,
        quiet_hours_start: quietHoursStart || "21:00",
        quiet_hours_end: quietHoursEnd || "09:00",
      },
      whatsapp_only: whatsappOnly,
      max_budget: parsedBudget,
    };

    setIsSubmitting(true);

    try {
      const response = await api.post<ResponseEnvelope<Campaign>>(
        "/api/campaigns",
        payload
      );

      const createdCampaign = response?.data;
      if (!createdCampaign?.id) {
        throw new Error("Invalid response received from server");
      }

      if (startDiscoveryImmediately) {
        router.push(`/campaigns/${createdCampaign.id}`);
      } else {
        router.push("/campaigns");
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Failed to create campaign. Please check inputs and server connection.";
      setErrorMessage(msg);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto pb-28 space-y-8">
      {/* Header & Back link */}
      <div className="space-y-2">
        <Link
          href="/campaigns"
          className="inline-flex items-center text-xs text-muted-foreground hover:text-foreground transition-colors -ml-1"
        >
          <ArrowLeft className="mr-1 h-3.5 w-3.5" />
          Back to campaigns
        </Link>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            New campaign
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Configure your local business search criteria, opportunity signals, and messaging limits
          </p>
        </div>
      </div>

      {/* Global Form Error Notice */}
      {errorMessage && (
        <div className="p-4 rounded-md bg-problem-soft border border-problem/30 text-problem flex items-center gap-2 text-sm">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Section 1: Who to find */}
      <section className="p-6 rounded-md bg-card border border-border space-y-6">
        <div className="border-b border-border pb-3">
          <h2 className="text-base font-semibold text-foreground">
            1. Who to find
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Target industry, location, keywords, and volume of leads
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="camp-name">
              Campaign name <span className="text-problem">*</span>
            </Label>
            <Input
              id="camp-name"
              placeholder="Campaign name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-9"
            />
            <p className="text-[11px] text-muted-foreground">
              A recognizable title for organizing your work queue
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="camp-industry">
              Industry <span className="text-problem">*</span>
            </Label>
            <Select
              value={selectedIndustryId}
              items={INDUSTRY_TEMPLATES.map((t) => ({ value: t.id, label: t.label }))}
              onValueChange={(val) => {
                if (val) handleIndustryChange(val);
              }}
            >
              <SelectTrigger id="camp-industry" className="w-full">
                <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />
                <SelectValue placeholder="Choose industry..." />
              </SelectTrigger>
              <SelectContent className="w-(--anchor-width) min-w-72">
                {INDUSTRY_GROUPS.map((group) => {
                  const groupItems = group.ids
                    .map((id) => INDUSTRY_TEMPLATES.find((t) => t.id === id))
                    .filter((t): t is NonNullable<typeof t> => Boolean(t));
                  if (groupItems.length === 0) return null;
                  return (
                    <SelectGroup key={group.label}>
                      <SelectLabel>{group.label}</SelectLabel>
                      {groupItems.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="camp-location">
              City or target area <span className="text-problem">*</span>
            </Label>
            <Input
              id="camp-location"
              placeholder="City or area"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="h-9"
            />
          </div>

          {isCustomIndustry && (
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="camp-custom-industry">
                Custom industry title <span className="text-problem">*</span>
              </Label>
              <Input
                id="camp-custom-industry"
                placeholder="Industry title"
                value={customIndustryLabel}
                onChange={(e) => setCustomIndustryLabel(e.target.value)}
                className="h-9"
              />
            </div>
          )}

          {/* Real Industry Template Summary per UI-UX.md Section 6.4 */}
          <div className="md:col-span-2 p-3 rounded-md bg-secondary border border-border/60 text-xs text-foreground flex items-start gap-2">
            <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <span className="leading-relaxed">
              {currentTemplate.summaryChecks}
            </span>
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="camp-keywords">Additional search keywords (Optional)</Label>
            <Input
              id="camp-keywords"
              placeholder="Keywords separated by commas"
              value={keywordsInput}
              onChange={(e) => setKeywordsInput(e.target.value)}
              className="h-9"
            />
            <p className="text-[11px] text-muted-foreground">
              Added to search query variations for Google Places discovery
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="camp-target-leads">Target leads</Label>
            <Input
              id="camp-target-leads"
              type="number"
              min="1"
              max="500"
              value={targetLeads}
              onChange={(e) => setTargetLeads(parseInt(e.target.value) || 0)}
              className="h-9 tabular-nums"
            />
            <p className="text-[11px] text-muted-foreground">
              Maximum businesses to collect in this run (Default: 50)
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="camp-min-rating">Minimum Google rating (Optional)</Label>
            <Select
              value={String(minRating)}
              items={RATING_OPTIONS.map((r) => ({ value: r.value, label: r.label }))}
              onValueChange={(val) => {
                if (val !== null) setMinRating(parseFloat(val));
              }}
            >
              <SelectTrigger id="camp-min-rating" className="w-full">
                <Star className="h-4 w-4 text-amber-500 shrink-0" />
                <SelectValue placeholder="Any rating (0.0+)" />
              </SelectTrigger>
              <SelectContent className="w-(--anchor-width) min-w-64">
                {RATING_OPTIONS.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    <span className="font-medium text-foreground">{r.label}</span>
                    <span className="text-[11px] text-muted-foreground">{r.hint}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </section>

      {/* Section 2: What you offer */}
      <section className="p-6 rounded-md bg-card border border-border space-y-4">
        <div className="border-b border-border pb-3">
          <h2 className="text-base font-semibold text-foreground">
            2. What you offer &amp; outreach language
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Pitch websites, ads, banners, videos/Reels, or any custom question in your preferred language
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="camp-service">Service playbook</Label>
            <Select
              value={serviceCategory}
              items={SERVICE_PLAYBOOKS.map((p) => ({ value: p.id, label: p.label }))}
              onValueChange={(val) => {
                if (!val) return;
                const nextCat = val as ServiceCategory;
                const playbook = getServicePlaybook(nextCat);
                setServiceCategory(nextCat);
                setServiceOffered(playbook.serviceOffered);
                setSelectedSignals(playbook.defaultSignals);
              }}
            >
              <SelectTrigger id="camp-service" className="w-full">
                {getPlaybookIcon(serviceCategory)}
                <SelectValue placeholder="Choose service playbook..." />
              </SelectTrigger>
              <SelectContent className="w-(--anchor-width) min-w-80">
                {SERVICE_PLAYBOOKS.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5">{getPlaybookIcon(p.id)}</div>
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <span className="font-medium text-foreground">{p.label}</span>
                        <span className="text-[11px] text-muted-foreground whitespace-normal leading-snug">
                          {p.description}
                        </span>
                      </div>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[11px] text-muted-foreground">
              {getServicePlaybook(serviceCategory).description}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="camp-outreach-tone">Outreach language &amp; tone</Label>
            <Select
              value={outreachTone}
              items={OUTREACH_TONES.map((t) => ({ value: t.id, label: t.label }))}
              onValueChange={(val) => {
                if (val) setOutreachTone(val as OutreachTone);
              }}
            >
              <SelectTrigger id="camp-outreach-tone" className="w-full">
                <Languages className="h-4 w-4 text-primary shrink-0" />
                <SelectValue placeholder="Select tone..." />
              </SelectTrigger>
              <SelectContent className="w-(--anchor-width) min-w-80">
                {OUTREACH_TONES.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    <div className="flex flex-col gap-1 min-w-0 w-full">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-foreground">{t.label}</span>
                        <span className="rounded-full bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                          {getToneBadgeText(t.id)}
                        </span>
                      </div>
                      <span className="text-[11px] text-muted-foreground whitespace-normal leading-snug line-clamp-2">
                        {t.preview}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[11px] text-muted-foreground truncate">
              Sample: {OUTREACH_TONES.find((t) => t.id === outreachTone)?.preview}
            </p>
          </div>

          {serviceCategory === "custom_outreach" && (
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="camp-custom-service">Custom service / offer title</Label>
              <Input
                id="camp-custom-service"
                placeholder="e.g., Festive Promo Banners + Instagram Ads Bundle"
                value={customService}
                onChange={(e) => setCustomService(e.target.value)}
                className="h-9"
              />
            </div>
          )}

          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="camp-custom-pitch">
              Exact offer or question to ask prospects (Optional)
            </Label>
            <textarea
              id="camp-custom-pitch"
              rows={2}
              maxLength={1000}
              placeholder={getServicePlaybook(serviceCategory).pitchPlaceholder}
              value={customPitchGoal}
              onChange={(e) => setCustomPitchGoal(e.target.value)}
              className="w-full rounded-md border border-input bg-card px-3 py-2 text-sm shadow-2xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring text-foreground placeholder:text-muted-foreground"
            />
            <p className="text-[11px] text-muted-foreground">
              AI will lead every WhatsApp message with this exact offer or question instead of generic website pitches.
            </p>
          </div>
        </div>
      </section>

      {/* Section 3: What to look for */}
      <section className="p-6 rounded-md bg-card border border-border space-y-4">
        <div className="border-b border-border pb-3">
          <h2 className="text-base font-semibold text-foreground">
            3. What to look for
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Opportunity signals evaluated during website audits and AI analysis
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          {STANDARD_OPPORTUNITY_SIGNALS.map((signal) => {
            const isChecked = selectedSignals.includes(signal.id);
            return (
              <label
                key={signal.id}
                className={`flex items-start gap-3 p-3 rounded-md border cursor-pointer select-none transition-colors ${
                  isChecked
                    ? "bg-secondary/70 border-primary/40 text-foreground"
                    : "bg-card border-border hover:bg-muted/40 text-muted-foreground"
                }`}
              >
                <Checkbox
                  checked={isChecked}
                  onCheckedChange={() => handleSignalToggle(signal.id)}
                  className="mt-0.5"
                />
                <div className="space-y-0.5">
                  <div className="text-xs font-medium text-foreground">
                    {signal.label}
                  </div>
                  <div className="text-[11px] text-muted-foreground leading-relaxed">
                    {signal.description}
                  </div>
                </div>
              </label>
            );
          })}
        </div>
      </section>

      {/* Section 4: Messaging and limits */}
      <section className="p-6 rounded-md bg-card border border-border space-y-6">
        <div className="border-b border-border pb-3">
          <h2 className="text-base font-semibold text-foreground">
            4. Messaging and limits
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Quiet hours, follow-up parameters, and campaign budget
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="camp-gap">Follow-up gap (days)</Label>
            <Input
              id="camp-gap"
              type="number"
              min="1"
              max="30"
              value={followupGapDays}
              onChange={(e) => setFollowupGapDays(parseInt(e.target.value) || 1)}
              className="h-9 tabular-nums"
            />
            <p className="text-[11px] text-muted-foreground">
              Days to wait before scheduling follow-up drafts (Default: 3)
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="camp-max-followups">Maximum follow-ups</Label>
            <Input
              id="camp-max-followups"
              type="number"
              min="0"
              max="5"
              value={maxFollowups}
              onChange={(e) => setMaxFollowups(parseInt(e.target.value) || 0)}
              className="h-9 tabular-nums"
            />
            <p className="text-[11px] text-muted-foreground">
              Maximum follow-up messages per lead before closing (Default: 3, Max: 5)
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="camp-quiet-start">Quiet hours start (IST)</Label>
            <Input
              id="camp-quiet-start"
              type="time"
              value={quietHoursStart}
              onChange={(e) => setQuietHoursStart(e.target.value)}
              className="h-9 tabular-nums"
            />
            <p className="text-[11px] text-muted-foreground">
              Default 21:00 (9:00 PM IST)
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="camp-quiet-end">Quiet hours end (IST)</Label>
            <Input
              id="camp-quiet-end"
              type="time"
              value={quietHoursEnd}
              onChange={(e) => setQuietHoursEnd(e.target.value)}
              className="h-9 tabular-nums"
            />
            <p className="text-[11px] text-muted-foreground">
              Default 09:00 (9:00 AM IST)
            </p>
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="camp-budget">Maximum budget (₹ INR)</Label>
            <Input
              id="camp-budget"
              type="number"
              min="0"
              step="50"
              placeholder="0 (No limit)"
              value={maxBudget}
              onChange={(e) => setMaxBudget(e.target.value)}
              className="h-9 tabular-nums"
            />
            {/* Caution banner when budget is empty or zero per UI-UX.md Section 6.4 */}
            {(parseFloat(maxBudget) <= 0 || !maxBudget) && (
              <div className="mt-2 p-2.5 rounded-md bg-caution-soft border border-caution/30 text-caution flex items-center gap-2 text-xs">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>No budget set. Spending will not be capped.</span>
              </div>
            )}
          </div>

          <div className="md:col-span-2 pt-2">
            <label
              htmlFor="camp-whatsapp-only"
              className="flex items-start gap-3 p-3.5 rounded-md border border-border bg-muted/20 cursor-pointer hover:bg-muted/40 transition-colors"
            >
              <input
                id="camp-whatsapp-only"
                type="checkbox"
                checked={whatsappOnly}
                onChange={(e) => setWhatsappOnly(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-border accent-primary shrink-0"
              />
              <div className="space-y-0.5">
                <div className="text-xs font-medium text-foreground">
                  Collect WhatsApp-reachable mobile numbers only
                </div>
                <div className="text-[11px] text-muted-foreground leading-relaxed">
                  Automatically skips landline numbers (e.g., 0712 / 022), toll-free numbers, and businesses without a phone number during discovery.
                </div>
              </div>
            </label>
          </div>
        </div>
      </section>

      {/* Actions Footer in normal document flow so form controls are never obscured */}
      <div className="p-4 rounded-md bg-card border border-border mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/campaigns">
            <Button variant="ghost" size="sm" className="h-10 sm:h-9 text-xs">
              Cancel
            </Button>
          </Link>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              disabled={isSubmitting}
              onClick={() => handleSubmit(false)}
              className="h-10 sm:h-9 text-xs active:scale-[0.98] transition-transform"
            >
              {isSubmitting ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : null}
              Save draft
            </Button>
            <Button
              disabled={isSubmitting}
              onClick={() => handleSubmit(true)}
              className="h-10 sm:h-9 text-xs active:scale-[0.98] transition-transform"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  Creating...
                </>
              ) : (
                "Save & open campaign"
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

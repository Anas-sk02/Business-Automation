-- ============================================================
-- SignalForge AI — Usability, Multi-Service & WhatsApp Verification
-- Migration 003: Reachable Phone Filtering, Multi-Service Campaigns & Marketing Signals
-- ============================================================

-- 1. Campaigns: Multi-service modes, custom offer/question, tone & mobile-only flag
ALTER TABLE public.campaigns
  ADD COLUMN IF NOT EXISTS service_category TEXT NOT NULL DEFAULT 'website_build',
  ADD COLUMN IF NOT EXISTS custom_pitch_goal TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS outreach_tone TEXT NOT NULL DEFAULT 'conversational_english',
  ADD COLUMN IF NOT EXISTS whatsapp_only BOOLEAN NOT NULL DEFAULT true;

ALTER TABLE public.campaigns
  DROP CONSTRAINT IF EXISTS chk_campaigns_service_category;
ALTER TABLE public.campaigns
  ADD CONSTRAINT chk_campaigns_service_category CHECK (
    service_category IN (
      'website_build',
      'performance_ads',
      'creative_design',
      'video_reels',
      'social_media',
      'gmb_growth',
      'automation_chatbot',
      'custom_outreach'
    )
  );

ALTER TABLE public.campaigns
  DROP CONSTRAINT IF EXISTS chk_campaigns_outreach_tone;
ALTER TABLE public.campaigns
  ADD CONSTRAINT chk_campaigns_outreach_tone CHECK (
    outreach_tone IN (
      'conversational_english',
      'friendly_hinglish',
      'hindi'
    )
  );

-- 2. Leads: Phone classification & live WAHA WhatsApp verification status
ALTER TABLE public.leads
  ADD COLUMN IF NOT EXISTS phone_type TEXT NOT NULL DEFAULT 'unknown',
  ADD COLUMN IF NOT EXISTS whatsapp_status TEXT NOT NULL DEFAULT 'unknown',
  ADD COLUMN IF NOT EXISTS whatsapp_checked_at TIMESTAMPTZ;

ALTER TABLE public.leads
  DROP CONSTRAINT IF EXISTS chk_leads_phone_type;
ALTER TABLE public.leads
  ADD CONSTRAINT chk_leads_phone_type CHECK (
    phone_type IN ('mobile', 'fixed_line', 'toll_free', 'unknown')
  );

ALTER TABLE public.leads
  DROP CONSTRAINT IF EXISTS chk_leads_whatsapp_status;
ALTER TABLE public.leads
  ADD CONSTRAINT chk_leads_whatsapp_status CHECK (
    whatsapp_status IN ('verified', 'not_registered', 'landline', 'unknown')
  );

CREATE INDEX IF NOT EXISTS idx_leads_campaign_wa_status
  ON public.leads (campaign_id, whatsapp_status, phone_type);

-- 3. Website Audits: Marketing, Ad Pixel & Creative/Video Signal Flags
ALTER TABLE public.website_audits
  ADD COLUMN IF NOT EXISTS has_meta_pixel BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS has_google_tag BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS has_video_content BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS has_whatsapp_widget BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS marketing_signals JSONB NOT NULL DEFAULT '{}'::jsonb;

-- 4. One-time safe backfill for existing Indian leads:
-- Toll-free (1800/1860), Indian landlines (STD codes like +91712..., +91802..., +9122..., +9111...) vs 10-digit Indian mobiles (+916..9xxxxxxxxx)
UPDATE public.leads
SET
  phone_type = CASE
    WHEN phone IS NULL OR btrim(phone) = '' THEN 'unknown'
    WHEN phone ~ '^\+91(1800|1860)' THEN 'toll_free'
    WHEN phone ~ '^\+91(11|20|22|33|40|44|712|80[2-6])\d+$' THEN 'fixed_line'
    WHEN phone ~ '^\+91[6-9]\d{9}$' THEN 'mobile'
    ELSE phone_type
  END,
  whatsapp_status = CASE
    WHEN phone IS NULL OR btrim(phone) = '' THEN whatsapp_status
    WHEN phone ~ '^\+91(1800|1860|11|20|22|33|40|44|712|80[2-6])\d+$' THEN 'landline'
    ELSE whatsapp_status
  END
WHERE phone_type = 'unknown';

"""Prompt construction for generating personalized, evidence-based WhatsApp outreach drafts."""

from typing import Any, Dict, List, Optional


def build_message_generation_prompt(
    lead: Dict[str, Any],
    campaign: Dict[str, Any],
    profile: Dict[str, Any],
    analysis: Optional[Dict[str, Any]] = None,
    verified_evidence: Optional[List[Dict[str, Any]]] = None,
    custom_instructions: Optional[str] = None,
    followup_attempt: int = 0,
) -> str:
    """Build structured prompt for AI to generate a high-converting, honest WhatsApp message.

    Per docs/decisions.md Section 7 & 10:
    - Only verified evidence items may be referenced.
    - No fabricated revenue, false urgency, or claims about lost customers.
    - Mandatory opt-out line: 'Reply STOP to opt out'.
    - Output must be strict JSON containing message_body, template_variables, and evidence_cited.

    Args:
        lead: Lead dictionary from database.
        campaign: Campaign dictionary containing service_offered and industry context.
        profile: User profile dictionary containing sender full_name and company_name.
        analysis: Optional AI analysis dictionary from Stage 4.
        verified_evidence: Strictly filtered list of evidence_items with verification_status='verified'.
        custom_instructions: Optional user-provided tone/offer guidance.

    Returns:
        Structured system/user prompt string formatted for AIClient.
    """
    def _clean(val: Any, max_len: int = 150) -> str:
        if not val:
            return ""
        s = str(val).strip().replace("\r", " ").replace("\n", " ")
        return s[:max_len]

    business_name = _clean(lead.get("business_name") or "Business Owner", 150)
    website_url = _clean(lead.get("website_url"), 250)
    location = _clean(lead.get("address") or lead.get("city") or campaign.get("location") or "your area", 150)
    industry = _clean(campaign.get("industry_label") or lead.get("category") or "local business", 100)
    service_offered = _clean(campaign.get("service_offered") or "Digital Growth & Web Solutions", 150)
    wa_settings = campaign.get("whatsapp_settings") if isinstance(campaign.get("whatsapp_settings"), dict) else {}
    service_category = _clean(
        campaign.get("service_category") or wa_settings.get("service_category") or "website_build",
        60,
    )
    custom_pitch_goal = _clean(
        campaign.get("custom_pitch_goal") or wa_settings.get("custom_pitch_goal") or "",
        400,
    )
    outreach_tone = _clean(
        campaign.get("outreach_tone") or wa_settings.get("outreach_tone") or "conversational_english",
        40,
    ).lower()

    if outreach_tone == "friendly_hinglish":
        tone_guidance = (
            "Write in natural, warm Indian Hinglish (Roman script — e.g. 'Namaste / Hi ... aapke clinic/business ke liye...'). "
            "Use respectful 'aap', everyday conversational Hindi-English phrasing that Indian shop/clinic owners reply to naturally on WhatsApp. "
            "Avoid stiff corporate English."
        )
    elif outreach_tone == "hindi":
        tone_guidance = (
            "Write in polite, clear, easy-to-read Hindi (Devanagari script) suited for Indian local business owners on WhatsApp. "
            "Keep sentences short and respectful ('आप'), avoiding complex pure-Sanskrit vocabulary."
        )
    else:
        tone_guidance = (
            "Write in warm, conversational Indian business English (short, clear, zero corporate jargon)."
        )

    sender_name = _clean(profile.get("full_name") or "Business Specialist", 100)
    sender_company = _clean(profile.get("company_name") or "SignalForge Partner", 100)

    has_website = bool(website_url and website_url.strip())

    # Build evidence summary (sanitize descriptions to prevent prompt injection from crawled pages)
    evidence_lines: List[str] = []
    if verified_evidence:
        for idx, ev in enumerate(verified_evidence[:10], 1):
            title = _clean(ev.get("title") or ev.get("finding_title") or ev.get("finding") or "Observed issue", 120)
            desc = _clean(ev.get("description") or ev.get("recommendation") or "", 300)
            evidence_lines.append(f"{idx}. {title}: {desc}")
    evidence_text = "\n".join(evidence_lines) if evidence_lines else "None (No website or clean baseline audit)"

    # Pitch angle from analysis
    pitch_angle = ""
    recommended_service = service_offered
    if analysis and isinstance(analysis, dict):
        pitch_angle = _clean(analysis.get("pitch_angle") or "", 200)
        rec = analysis.get("recommended_service")
        if rec:
            recommended_service = _clean(rec, 150)

    # Sanitize custom user instructions to max 1,000 characters
    custom_inst_clean = (
        str(custom_instructions).strip()[:1000].replace("```", "'''")
        if custom_instructions
        else ""
    )
    followup_block = (
        f"### CONTEXT: FOLLOW-UP OUTREACH #{followup_attempt}\n"
        f"- This is follow-up #{followup_attempt} to an earlier message that received no reply.\n"
        f"- Keep the message extra concise (under 75 words), warm, polite, and respectful.\n"
        f"- Match the requested Language & Tone ({outreach_tone}).\n"
        f"- Do NOT make the prospect feel guilty or rushed. Gently check if they had a chance to review the previous note.\n"
        f"- End with a low-friction question and the mandatory opt-out line.\n"
        if followup_attempt > 0
        else ""
    )

    custom_instructions_block = (
        f"### USER CUSTOM INSTRUCTIONS:\n<user_guidance>\n{custom_inst_clean}\n</user_guidance>\n"
        if custom_inst_clean
        else ""
    )
    default_template_name = "business_website_intro" if has_website else "no_website_outreach"

    offer_anchor_text = (
        f"- Exact Campaign Offer / Question to Pitch (PRIMARY GOAL): {custom_pitch_goal}\n"
        if custom_pitch_goal
        else ""
    )

    prompt = f"""You are an elite, highly professional B2B outreach copywriter for SignalForge AI.
Your job is to write a warm, respectful, concise WhatsApp outreach message from a service provider to a business owner.

### SENDER INFORMATION
- Sender Name: {sender_name}
- Sender Company: {sender_company}
- Service Playbook: {service_category}
- Service Offered: {service_offered} (Recommended Angle: {recommended_service})
{offer_anchor_text}- Requested Language & Tone: {outreach_tone}

### PROSPECT BUSINESS
- Business Name: {business_name}
- Industry / Niche: {industry}
- Location: {location}
- Website URL: {website_url if has_website else 'NO WEBSITE listed'}
- Pitch Angle from Analysis: {pitch_angle or 'Help local business grow customers with our service'}

### VERIFIED AUDIT EVIDENCE (USE ONLY THESE FACTS IF RELEVANT TO THE SERVICE)
{evidence_text}

### MANDATORY OUTREACH GUIDELINES
1. **Service & Offer First:**
   - Lead with the **Service Offered** and **Exact Campaign Offer / Question** above (for example: Meta/Google Ads, Festive Banners, Reels/Video, Chatbot, Website, or Custom Question).
   - ONLY mention website/marketing findings from VERIFIED AUDIT EVIDENCE when they genuinely support this specific offer — never force "your website is slow" if we are pitching Banners, Reels, or a direct question.
   - NEVER claim lost revenue, specific lost customer numbers, or fabricated negative reviews.
   - NEVER use false urgency ("act now", "limited time offer").
2. **Language, Formatting & Length:**
   - **Language & Tone Rule:** {tone_guidance}
   - WhatsApp-native style: 3 to 4 short, readable paragraphs (around 60 to 110 words total).
   - End with a soft, direct question/CTA inviting a quick reply.
3. **Mandatory Opt-Out:**
   - The very last line of the message body MUST be in English exactly as:
     "Reply STOP to opt out"
4. **Template Variables for Fallback:**
   - Provide standard Twilio template variables matching:
     - Variable 1: recipient greeting (e.g. "there" or "Team {business_name}")
     - Variable 2: {business_name}
     - Variable 3: 1 short sentence summarizing the primary verified finding (e.g. "mobile layout issues making it hard for parents to read on phone")
     - Variable 4: {sender_name}
     - Variable 5: {sender_company}

{followup_block}

{custom_instructions_block}

### OUTPUT SPECIFICATION
You MUST respond with a single valid JSON object with NO surrounding markdown or backticks.
The JSON must adhere to this exact schema:
{{
  "message_body": "Full personalized WhatsApp message text with line breaks and the final 'Reply STOP to opt out' line.",
  "template_name": "{default_template_name}",
  "template_variables": {{
    "1": "there",
    "2": "{business_name}",
    "3": "primary specific verified issue summary",
    "4": "{sender_name}",
    "5": "{sender_company}"
  }},
  "evidence_cited": ["Brief title of verified finding(s) referenced"]
}}"""

    return prompt

// 19 Standard Industry Templates matching docs/industry-templates.md

export interface IndustryTemplate {
  id: string;
  label: string;
  icon: string;
  defaultKeywords: string[];
  summaryChecks: string;
  signals: Array<{ id: string; label: string; description: string }>;
}

export const STANDARD_OPPORTUNITY_SIGNALS = [
  {
    id: "no_website",
    label: "No website",
    description: "Business operates with only Google Maps presence and no official website",
  },
  {
    id: "mobile_issues",
    label: "Mobile layout issues",
    description: "Website viewport overflows or layout is broken on mobile devices",
  },
  {
    id: "missing_form",
    label: "Missing inquiry form",
    description: "No direct contact, registration, or appointment inquiry form online",
  },
  {
    id: "missing_whatsapp",
    label: "Missing WhatsApp link",
    description: "No direct WhatsApp chat or click-to-message CTA found on page",
  },
  {
    id: "poor_performance",
    label: "Slow load performance",
    description: "Page load time exceeds 3.5s or scores poorly on mobile performance",
  },
  {
    id: "missing_menu_catalog",
    label: "Missing catalog or menu",
    description: "No product, service catalog, or menu available online for browsing",
  },
  {
    id: "missing_ad_pixel",
    label: "No Meta Pixel or Google Ads tag",
    description: "Website has no Facebook Pixel or Google Analytics/Ads tracking installed",
  },
  {
    id: "no_social_presence",
    label: "No social media profiles linked",
    description: "Website lacks Instagram, Facebook, or YouTube channel links",
  },
  {
    id: "no_video_content",
    label: "No promo video or Reels embeds",
    description: "No promotional videos or Reels showcase found on the business page",
  },
  {
    id: "low_reviews",
    label: "Low Google rating or review count",
    description: "Business has fewer than 25 Google reviews or rating below 4.3 stars",
  },
];

export const INDUSTRY_TEMPLATES: IndustryTemplate[] = [
  {
    id: "coaching_institutes",
    label: "Coaching / Tuition / Education Centers",
    icon: "🏫",
    defaultKeywords: ["coaching classes", "tuition center", "study center"],
    summaryChecks: "We will check: online course listings, admission forms, fee structure, batch schedules, student testimonials, and WhatsApp inquiry.",
    signals: STANDARD_OPPORTUNITY_SIGNALS,
  },
  {
    id: "clinics",
    label: "Clinics / Hospitals / Doctors",
    icon: "🏥",
    defaultKeywords: ["clinic", "doctor", "healthcare center"],
    summaryChecks: "We will check: online appointment booking, doctor profiles, consultation timings, services list, and location directions.",
    signals: STANDARD_OPPORTUNITY_SIGNALS,
  },
  {
    id: "restaurants",
    label: "Restaurants / Cafes / Cloud Kitchens",
    icon: "🍕",
    defaultKeywords: ["restaurant", "cafe", "food delivery"],
    summaryChecks: "We will check: online menu with prices, food photos, table booking, direct ordering links, and opening hours.",
    signals: STANDARD_OPPORTUNITY_SIGNALS,
  },
  {
    id: "gyms",
    label: "Gyms / Fitness Centers / Yoga Studios",
    icon: "🏋️",
    defaultKeywords: ["gym", "fitness center", "yoga classes"],
    summaryChecks: "We will check: membership pricing, class schedules, trial offers, trainer profiles, and facility photos.",
    signals: STANDARD_OPPORTUNITY_SIGNALS,
  },
  {
    id: "electronics",
    label: "Electronics / Mobile Stores",
    icon: "📱",
    defaultKeywords: ["electronics shop", "mobile store", "gadget store"],
    summaryChecks: "We will check: product catalog, price visibility, repair/service section, EMI options, and WhatsApp order inquiry.",
    signals: STANDARD_OPPORTUNITY_SIGNALS,
  },
  {
    id: "clothing",
    label: "Clothing / Fashion Boutiques",
    icon: "👔",
    defaultKeywords: ["fashion boutique", "clothing store", "ethnic wear"],
    summaryChecks: "We will check: product gallery, categorized collections, size guides, new arrivals, and social/WhatsApp shopping.",
    signals: STANDARD_OPPORTUNITY_SIGNALS,
  },
  {
    id: "real_estate",
    label: "Real Estate / Property Dealers",
    icon: "🏠",
    defaultKeywords: ["property dealer", "real estate agent", "flats for sale"],
    summaryChecks: "We will check: property listings, search filters, property photos, pricing details, and lead callback forms.",
    signals: STANDARD_OPPORTUNITY_SIGNALS,
  },
  {
    id: "salons",
    label: "Salons / Spas / Beauty Parlors",
    icon: "💇",
    defaultKeywords: ["beauty parlor", "hair salon", "spa center"],
    summaryChecks: "We will check: online appointment booking, service menu with prices, bridal packages, and stylist portfolio.",
    signals: STANDARD_OPPORTUNITY_SIGNALS,
  },
  {
    id: "hotels",
    label: "Hotels / Homestays / Resorts",
    icon: "🏨",
    defaultKeywords: ["hotel", "homestay", "resort"],
    summaryChecks: "We will check: direct room booking, room gallery, amenities list, location directions, and customer reviews.",
    signals: STANDARD_OPPORTUNITY_SIGNALS,
  },
  {
    id: "manufacturers",
    label: "Manufacturers / Wholesalers",
    icon: "🏭",
    defaultKeywords: ["manufacturer", "wholesaler", "supplier"],
    summaryChecks: "We will check: product catalog, MOQ information, facility photos, export details, and bulk RFQ inquiry forms.",
    signals: STANDARD_OPPORTUNITY_SIGNALS,
  },
  {
    id: "repair_services",
    label: "Repair / Service Centers",
    icon: "🔧",
    defaultKeywords: ["repair center", "service center", "appliance repair"],
    summaryChecks: "We will check: service categories, repair pricing, online doorstep booking, warranty policies, and brands serviced.",
    signals: STANDARD_OPPORTUNITY_SIGNALS,
  },
  {
    id: "auto_dealers",
    label: "Car Dealers / Auto Service",
    icon: "🚗",
    defaultKeywords: ["car dealer", "used cars", "auto service center"],
    summaryChecks: "We will check: vehicle inventory, test drive booking, service scheduling, EMI calculator, and vehicle photos.",
    signals: STANDARD_OPPORTUNITY_SIGNALS,
  },
  {
    id: "pharmacies",
    label: "Pharmacies / Medical Stores",
    icon: "💊",
    defaultKeywords: ["pharmacy", "medical store", "chemist"],
    summaryChecks: "We will check: online medicine ordering, prescription upload, home delivery info, and store timings.",
    signals: STANDARD_OPPORTUNITY_SIGNALS,
  },
  {
    id: "schools",
    label: "Schools / Colleges",
    icon: "🎓",
    defaultKeywords: ["school", "college", "international school"],
    summaryChecks: "We will check: admission portal, fee structure, academic curriculum, campus gallery, and contact information.",
    signals: STANDARD_OPPORTUNITY_SIGNALS,
  },
  {
    id: "legal_consulting",
    label: "Lawyers / CAs / Consultants",
    icon: "⚖️",
    defaultKeywords: ["advocate", "chartered accountant", "business consultant"],
    summaryChecks: "We will check: practice areas, professional credentials, consultation booking, case studies, and office hours.",
    signals: STANDARD_OPPORTUNITY_SIGNALS,
  },
  {
    id: "photography",
    label: "Photography / Videography",
    icon: "📸",
    defaultKeywords: ["wedding photographer", "photo studio", "videographer"],
    summaryChecks: "We will check: portfolio gallery, package pricing, booking inquiries, client testimonials, and equipment showcase.",
    signals: STANDARD_OPPORTUNITY_SIGNALS,
  },
  {
    id: "finance_insurance",
    label: "Banks / Finance / Insurance",
    icon: "🏦",
    defaultKeywords: ["insurance agent", "loan consultant", "financial advisor"],
    summaryChecks: "We will check: financial products, EMI calculator, branch locator, online application forms, and support links.",
    signals: STANDARD_OPPORTUNITY_SIGNALS,
  },
  {
    id: "supermarkets",
    label: "General Stores / Supermarkets",
    icon: "🛒",
    defaultKeywords: ["supermarket", "grocery store", "departmental store"],
    summaryChecks: "We will check: product catalog, online ordering, delivery zones, promotional offers, and store contact info.",
    signals: STANDARD_OPPORTUNITY_SIGNALS,
  },
  {
    id: "custom",
    label: "Other (Type your own industry)",
    icon: "✨",
    defaultKeywords: [],
    summaryChecks: "We will check: mobile usability, contact forms, page load speed, WhatsApp link, and online visibility.",
    signals: STANDARD_OPPORTUNITY_SIGNALS,
  },
];

export function getIndustryTemplate(id: string): IndustryTemplate {
  const found = INDUSTRY_TEMPLATES.find((t) => t.id === id);
  return found || INDUSTRY_TEMPLATES[INDUSTRY_TEMPLATES.length - 1];
}

export interface ServicePlaybook {
  id:
    | "website_build"
    | "performance_ads"
    | "creative_design"
    | "video_reels"
    | "social_media"
    | "gmb_growth"
    | "automation_chatbot"
    | "custom_outreach";
  label: string;
  serviceOffered: string;
  description: string;
  defaultSignals: string[];
  pitchPlaceholder: string;
}

export const SERVICE_PLAYBOOKS: ServicePlaybook[] = [
  {
    id: "website_build",
    label: "Website Development / Redesign",
    serviceOffered: "Website Development",
    description: "Pitch new websites or redesigns based on speed, SSL, and mobile audit findings.",
    defaultSignals: ["no_website", "mobile_issues", "missing_form", "missing_whatsapp"],
    pitchPlaceholder: "e.g., Ask if they want a fast mobile website with direct WhatsApp booking",
  },
  {
    id: "performance_ads",
    label: "Meta & Google Ads (Lead Generation)",
    serviceOffered: "Meta & Google Ads",
    description: "Pitch paid ads based on missing Meta Pixel, tracking tags, and lead capture.",
    defaultSignals: ["missing_ad_pixel", "missing_form", "missing_whatsapp"],
    pitchPlaceholder: "e.g., Ask if they want more daily enquiries via Instagram & Google local ads",
  },
  {
    id: "creative_design",
    label: "Banners, Posters & Graphic Design",
    serviceOffered: "Banners & Graphic Design",
    description: "Pitch festive banners, offer flyers, social creatives, and branding kits.",
    defaultSignals: ["no_social_presence", "missing_menu_catalog", "no_video_content"],
    pitchPlaceholder: "e.g., Offer 5 custom festive banners & clinic offer posters to test first",
  },
  {
    id: "video_reels",
    label: "Reels & Promo Video Production",
    serviceOffered: "Reels & Video Production",
    description: "Pitch short-form Instagram Reels, promo video ads, and explainer edits.",
    defaultSignals: ["no_video_content", "no_social_presence", "missing_ad_pixel"],
    pitchPlaceholder: "e.g., Ask if they want short promotional Reels / video ads for local reach",
  },
  {
    id: "social_media",
    label: "Social Media Management",
    serviceOffered: "Social Media Management",
    description: "Pitch monthly Instagram/Facebook content, posts, and engagement growth.",
    defaultSignals: ["no_social_presence", "no_video_content", "low_reviews"],
    pitchPlaceholder: "e.g., Offer weekly Instagram & Google post handling to bring repeat local walk-ins",
  },
  {
    id: "gmb_growth",
    label: "Google Maps & Review Growth",
    serviceOffered: "Google Maps & Review Growth",
    description: "Pitch Google Business Profile optimization and local review growth.",
    defaultSignals: ["low_reviews", "missing_whatsapp", "no_website"],
    pitchPlaceholder: "e.g., Ask if they want help ranking higher on Google Maps with more 5-star reviews",
  },
  {
    id: "automation_chatbot",
    label: "WhatsApp & AI Chatbot Automation",
    serviceOffered: "WhatsApp Automation & Chatbot",
    description: "Pitch instant WhatsApp auto-replies, appointment reminders, and enquiry bots.",
    defaultSignals: ["missing_whatsapp", "missing_form"],
    pitchPlaceholder: "e.g., Ask if they need automated WhatsApp replies and appointment booking for enquiries",
  },
  {
    id: "custom_outreach",
    label: "Custom Service / Direct Question",
    serviceOffered: "Custom Service",
    description: "Pitch any custom product, partnership, or ask any direct question without website prerequisites.",
    defaultSignals: ["missing_whatsapp", "no_social_presence"],
    pitchPlaceholder: "Write the exact offer or question you want AI to ask every prospect...",
  },
];

export function getServicePlaybook(id?: string | null): ServicePlaybook {
  return SERVICE_PLAYBOOKS.find((p) => p.id === id) || SERVICE_PLAYBOOKS[0];
}

export interface OutreachToneOption {
  id: "conversational_english" | "friendly_hinglish" | "hindi";
  label: string;
  preview: string;
}

export const OUTREACH_TONES: OutreachToneOption[] = [
  {
    id: "conversational_english",
    label: "Conversational English",
    preview: "Hi Apex Clinic team! Quick question — would you like sample festive promo banners for...",
  },
  {
    id: "friendly_hinglish",
    label: "Friendly Hinglish (Roman Hindi + English)",
    preview: "Hi Apex Clinic team! Aapke business ke liye hum short promo Reels aur banners banate hain...",
  },
  {
    id: "hindi",
    label: "Hindi (Devanagari)",
    preview: "नमस्ते Apex Clinic टीम! क्या आप अपने बिज़नेस के लिए प्रमोशनल पोस्टर और रील्स बनवाना चाहेंगे?",
  },
];

export function getOutreachToneLabel(id?: string | null): string {
  const found = OUTREACH_TONES.find((t) => t.id === id);
  return found ? found.label : "Conversational English";
}

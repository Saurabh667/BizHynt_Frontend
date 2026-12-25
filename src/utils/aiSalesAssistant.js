export const AI_LANGUAGES = ["English", "Hindi", "Hinglish"];

export const AI_TONES = [
  {
    value: "Friendly",
    description: "Warm, approachable and helpful language.",
  },
  {
    value: "Professional",
    description: "Polished, respectful and business-oriented.",
  },
  {
    value: "Persuasive",
    description: "Benefit-focused without being pushy.",
  },
  {
    value: "Casual",
    description: "Relaxed, simple and conversational.",
  },
];

export const AI_LENGTHS = [
  { value: "Short", hint: "WA 40–70w · Email 80–120w · Call 60–100w" },
  { value: "Medium", hint: "WA 70–110w · Email 120–180w · Call 100–160w" },
  { value: "Detailed", hint: "WA 110–160w · Email 180–250w · Call 160–220w" },
];

export function validateSalesProfileForm(form = {}) {
  const checks = [
    ["businessName", "Business / company name"],
    ["businessType", "Business type"],
    ["businessDescription", "Business description"],
    ["services", "Products or services"],
    ["targetCustomers", "Target customers"],
    ["differentiators", "Main selling points and differentiators"],
  ];
  for (const [key, label] of checks) {
    if (!String(form[key] || "").trim()) {
      return `${label} is required.`;
    }
  }
  return "";
}

export function getPlanLabel(usage) {
  if (!usage) return "";
  if (usage.planTier === "business") return "Business";
  if (usage.planTier === "growth") return "Growth";
  return usage.planName || "Free";
}

export function formatUsageSummary(usage) {
  if (!usage || !usage.eligible) {
    return {
      isLocked: true,
      isExpired: usage?.reasonCode === "subscription_expired",
      isDisabledByAdmin: usage?.reasonCode === "feature_disabled",
      label: getPlanLabel(usage),
      used: 0,
      dailyLimit: 0,
      remaining: 0,
      percent: 0,
      limitReached: true,
      text: "",
    };
  }
  const label = getPlanLabel(usage);
  const used = Number(usage.used || 0);
  const dailyLimit = Number(usage.dailyLimit || 0);
  const remaining = Math.max(0, Number(usage.remaining ?? dailyLimit - used));
  const percent = dailyLimit > 0 ? Math.min(100, Math.round((used / dailyLimit) * 100)) : 0;
  return {
    isLocked: false,
    isExpired: false,
    isDisabledByAdmin: false,
    label,
    used,
    dailyLimit,
    remaining,
    percent,
    limitReached: remaining <= 0,
    text: `${label}: ${used}/${dailyLimit} generations used today.`,
  };
}

export function buildWhatsAppUrl(phone, text) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length < 7) return null;
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text || "")}`;
}

export function buildMailtoUrl(email, subject, body) {
  const cleanEmail = String(email || "").trim();
  if (!cleanEmail || !cleanEmail.includes("@")) return null;
  return `mailto:${encodeURIComponent(cleanEmail)}?subject=${encodeURIComponent(
    subject || ""
  )}&body=${encodeURIComponent(body || "")}`;
}

export function hasPreferenceChanges(profile, { language, tone, length }) {
  if (!profile) return false;
  return (
    language !== profile.preferredLanguage ||
    tone !== profile.preferredTone ||
    length !== profile.preferredLength
  );
}

export function buildGenerationPayload({
  profile,
  language,
  tone,
  length,
  savePrefsOnGenerate = false,
  channel = null,
}) {
  const modified = hasPreferenceChanges(profile, { language, tone, length });
  const payload = {
    language,
    tone,
    length,
    savePreferences: modified ? Boolean(savePrefsOnGenerate) : false,
  };
  if (channel) {
    payload.channel = channel;
  }
  return payload;
}

export function buildEditPayload(channel, { subject = "", body = "" }) {
  const cleanBody = String(body || "").trim();
  if (!cleanBody) {
    return { error: "Message content cannot be empty.", payload: null };
  }
  if (channel === "email") {
    const cleanSubject = String(subject || "").trim();
    if (!cleanSubject) {
      return { error: "Email subject cannot be empty.", payload: null };
    }
    return {
      error: "",
      payload: { editedEmailSubject: cleanSubject, editedContent: cleanBody },
    };
  }
  return { error: "", payload: { editedContent: cleanBody } };
}

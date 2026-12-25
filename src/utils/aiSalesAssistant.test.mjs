import test from "node:test";
import assert from "node:assert/strict";

import {
  buildEditPayload,
  buildGenerationPayload,
  buildMailtoUrl,
  buildWhatsAppUrl,
  formatUsageSummary,
  hasPreferenceChanges,
  validateSalesProfileForm,
} from "./aiSalesAssistant.js";

const SAMPLE_PROFILE = {
  businessName: "BizHynt Agency",
  businessType: "Digital Marketing",
  businessDescription: "We help local businesses grow online.",
  services: "SEO, Websites, Google Ads",
  targetCustomers: "Dental clinics and salons",
  differentiators: "Fast turnaround and clear ROI",
  preferredLanguage: "English",
  preferredTone: "Professional",
  preferredLength: "Medium",
};

test("1. Onboarding form validation requires all core business fields", () => {
  assert.equal(validateSalesProfileForm(SAMPLE_PROFILE), "");
  assert.match(
    validateSalesProfileForm({ ...SAMPLE_PROFILE, businessName: "  " }),
    /Business \/ company name is required/
  );
  assert.match(
    validateSalesProfileForm({ ...SAMPLE_PROFILE, differentiators: "" }),
    /differentiators is required/
  );
});

test("2. Usage display & upgrade restrictions for Free, Starter, Expired, Growth, and Business", () => {
  const free = formatUsageSummary({ eligible: false, planTier: "free", reasonCode: "subscription_required" });
  assert.equal(free.isLocked, true);
  assert.equal(free.isExpired, false);
  assert.equal(free.limitReached, true);

  const starter = formatUsageSummary({ eligible: false, planTier: "starter", reasonCode: "plan_ineligible" });
  assert.equal(starter.isLocked, true);
  assert.equal(starter.label, "Free");

  const expired = formatUsageSummary({ eligible: false, planTier: "expired", reasonCode: "subscription_expired" });
  assert.equal(expired.isLocked, true);
  assert.equal(expired.isExpired, true);

  const growth = formatUsageSummary({ eligible: true, planTier: "growth", used: 4, dailyLimit: 10, remaining: 6 });
  assert.equal(growth.isLocked, false);
  assert.equal(growth.text, "Growth: 4/10 generations used today.");
  assert.equal(growth.remaining, 6);
  assert.equal(growth.percent, 40);
  assert.equal(growth.limitReached, false);

  const businessFull = formatUsageSummary({ eligible: true, planTier: "business", used: 15, dailyLimit: 15, remaining: 0 });
  assert.equal(businessFull.text, "Business: 15/15 generations used today.");
  assert.equal(businessFull.limitReached, true);
});

test("3. Generation & regeneration payloads do not silently overwrite saved preferences", () => {
  assert.equal(
    hasPreferenceChanges(SAMPLE_PROFILE, {
      language: "English",
      tone: "Professional",
      length: "Medium",
    }),
    false
  );
  assert.equal(
    hasPreferenceChanges(SAMPLE_PROFILE, {
      language: "English",
      tone: "Friendly",
      length: "Medium",
    }),
    true
  );

  const oneOff = buildGenerationPayload({
    profile: SAMPLE_PROFILE,
    language: "Hinglish",
    tone: "Casual",
    length: "Short",
    savePrefsOnGenerate: false,
  });
  assert.equal(oneOff.savePreferences, false);
  assert.equal(oneOff.tone, "Casual");
  assert.equal(oneOff.language, "Hinglish");

  const savedRegen = buildGenerationPayload({
    profile: SAMPLE_PROFILE,
    language: "English",
    tone: "Persuasive",
    length: "Detailed",
    savePrefsOnGenerate: true,
    channel: "email",
  });
  assert.equal(savedRegen.savePreferences, true);
  assert.equal(savedRegen.channel, "email");
});

test("4. Editing payload validation preserves subject/body checks", () => {
  const emptyWa = buildEditPayload("whatsapp", { body: "   " });
  assert.equal(emptyWa.payload, null);
  assert.match(emptyWa.error, /cannot be empty/);

  const validWa = buildEditPayload("whatsapp", { body: "Updated WhatsApp text" });
  assert.deepEqual(validWa.payload, { editedContent: "Updated WhatsApp text" });

  const missingSubj = buildEditPayload("email", { subject: "", body: "Email body" });
  assert.equal(missingSubj.payload, null);
  assert.match(missingSubj.error, /subject cannot be empty/);

  const validEmail = buildEditPayload("email", { subject: "New Subj", body: "New Body" });
  assert.deepEqual(validEmail.payload, {
    editedEmailSubject: "New Subj",
    editedContent: "New Body",
  });
});

test("5. WhatsApp and Email quick-action URL builders handle valid and missing contact info", () => {
  assert.equal(buildWhatsAppUrl("", "Hi"), null);
  assert.equal(
    buildWhatsAppUrl("9876543210", "Hello team!"),
    "https://wa.me/919876543210?text=Hello%20team!"
  );
  assert.equal(buildMailtoUrl("invalid", "Hi", "Body"), null);
  assert.equal(
    buildMailtoUrl("lead@example.com", "Quick idea", "Hello there"),
    "mailto:lead%40example.com?subject=Quick%20idea&body=Hello%20there"
  );
});

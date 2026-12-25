import { useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, PencilLine } from "lucide-react";
import toast from "react-hot-toast";

import aiService from "../../../services/aiService";
import { AI_LANGUAGES, AI_LENGTHS, AI_TONES, validateSalesProfileForm } from "../../../utils/aiSalesAssistant";
import Modal from "../../common/Modal";

const EMPTY_FORM = {
  businessName: "",
  businessType: "",
  businessDescription: "",
  services: "",
  targetCustomers: "",
  differentiators: "",
  preferredLanguage: "English",
  preferredTone: "Professional",
  preferredLength: "Medium",
};

export default function SalesProfileModal({
  isOpen,
  onClose,
  initialProfile = null,
  onSaved,
  generateAfterSave = false,
}) {
  const [step, setStep] = useState("form"); // "form" | "review"
  const [form, setForm] = useState(() =>
    initialProfile
      ? {
          businessName: initialProfile.businessName || "",
          businessType: initialProfile.businessType || "",
          businessDescription: initialProfile.businessDescription || "",
          services: initialProfile.services || "",
          targetCustomers: initialProfile.targetCustomers || "",
          differentiators: initialProfile.differentiators || "",
          preferredLanguage: initialProfile.preferredLanguage || "English",
          preferredTone: initialProfile.preferredTone || "Professional",
          preferredLength: initialProfile.preferredLength || "Medium",
        }
      : EMPTY_FORM
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (error) setError("");
  };

  const handleReview = (e) => {
    e.preventDefault();
    const validationError = validateSalesProfileForm(form);
    if (validationError) {
      setError(validationError);
      return;
    }
    setError("");
    setStep("review");
  };

  const handleConfirmSave = async () => {
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      const payload = {
        businessName: form.businessName.trim(),
        businessType: form.businessType.trim(),
        businessDescription: form.businessDescription.trim(),
        services: form.services.trim(),
        targetCustomers: form.targetCustomers.trim(),
        differentiators: form.differentiators.trim(),
        preferredLanguage: form.preferredLanguage,
        preferredTone: form.preferredTone,
        preferredLength: form.preferredLength,
      };
      const res = await aiService.saveProfile(payload, { isUpdate: Boolean(initialProfile) });
      toast.success(
        initialProfile
          ? "Sales profile updated."
          : "Sales profile saved! Ready to generate personalized outreach."
      );
      if (onSaved) {
        onSaved(res.profile, res.usage, { shouldGenerate: generateAfterSave });
      }
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save Sales Profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !saving && onClose()}
      title={
        step === "review"
          ? "Review Your Sales Profile"
          : initialProfile
            ? "Edit Sales Profile"
            : "Set Up Your Sales Profile"
      }
      description={
        step === "review"
          ? "Please confirm these details before saving. BizHynt uses this profile to personalize your sales messages."
          : "Tell BizHynt about your business once. We'll use it to write natural, personalized outreach for every lead."
      }
      size="lg"
    >
      {step === "form" ? (
        <form onSubmit={handleReview} className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0B1528] dark:text-slate-200">
                Business / Company Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                maxLength={255}
                value={form.businessName}
                onChange={(e) => updateField("businessName", e.target.value)}
                placeholder="e.g., BizHynt Digital Solutions"
                className="field w-full"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0B1528] dark:text-slate-200">
                Business Type <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                maxLength={150}
                value={form.businessType}
                onChange={(e) => updateField("businessType", e.target.value)}
                placeholder="e.g., Digital Marketing Agency, SaaS, Consulting"
                className="field w-full"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#0B1528] dark:text-slate-200">
              Describe Your Business <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              maxLength={3000}
              value={form.businessDescription}
              onChange={(e) => updateField("businessDescription", e.target.value)}
              placeholder="Explain what your company does in plain language, who you help, and how you work..."
              className="field w-full resize-y"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#0B1528] dark:text-slate-200">
              Products or Services You Offer <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              maxLength={3000}
              value={form.services}
              onChange={(e) => updateField("services", e.target.value)}
              placeholder="List the core products, packages, or services you want to pitch..."
              className="field w-full resize-y"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#0B1528] dark:text-slate-200">
              Target Customers <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={2}
              maxLength={2000}
              value={form.targetCustomers}
              onChange={(e) => updateField("targetCustomers", e.target.value)}
              placeholder="e.g., Local dental clinics, growing D2C brands, B2B manufacturers..."
              className="field w-full resize-y"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#0B1528] dark:text-slate-200">
              Main Selling Points &amp; Differentiators <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={2}
              maxLength={2000}
              value={form.differentiators}
              onChange={(e) => updateField("differentiators", e.target.value)}
              placeholder="What makes prospects choose you over alternatives? (e.g., turnaround time, ROI focus, dedicated support)"
              className="field w-full resize-y"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0B1528] dark:text-slate-200">
                Preferred Language
              </label>
              <select
                value={form.preferredLanguage}
                onChange={(e) => updateField("preferredLanguage", e.target.value)}
                className="field w-full"
              >
                {AI_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0B1528] dark:text-slate-200">
                Preferred Tone
              </label>
              <select
                value={form.preferredTone}
                onChange={(e) => updateField("preferredTone", e.target.value)}
                className="field w-full"
              >
                {AI_TONES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.value}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#0B1528] dark:text-slate-200">
                Message Length
              </label>
              <select
                value={form.preferredLength}
                onChange={(e) => updateField("preferredLength", e.target.value)}
                className="field w-full"
              >
                {AI_LENGTHS.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.value}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 dark:border-slate-800 sm:flex-row sm:justify-end">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1d4ed8]"
            >
              Review Summary
              <ArrowRight size={15} />
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm dark:border-slate-800 dark:bg-slate-950/60">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <SummaryItem label="Business / Company Name" value={form.businessName} />
              <SummaryItem label="Business Type" value={form.businessType} />
            </div>
            <SummaryItem label="Business Description" value={form.businessDescription} multiline />
            <SummaryItem label="Products / Services" value={form.services} multiline />
            <SummaryItem label="Target Customers" value={form.targetCustomers} multiline />
            <SummaryItem label="Selling Points & Differentiators" value={form.differentiators} multiline />
            <div className="grid grid-cols-3 gap-3 border-t border-slate-200 pt-3 dark:border-slate-800">
              <SummaryItem label="Language" value={form.preferredLanguage} />
              <SummaryItem label="Tone" value={form.preferredTone} />
              <SummaryItem label="Length" value={form.preferredLength} />
            </div>
          </div>

          <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 dark:border-slate-800 sm:flex-row sm:justify-between">
            <button
              type="button"
              disabled={saving}
              onClick={() => setStep("form")}
              className="btn-secondary inline-flex items-center justify-center gap-2"
            >
              <ArrowLeft size={15} />
              Edit Details
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleConfirmSave}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1d4ed8] disabled:opacity-50"
            >
              {saving ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <CheckCircle2 size={15} />
                  {generateAfterSave && !initialProfile
                    ? "Save Profile & Continue"
                    : "Save Sales Profile"}
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function SummaryItem({ label, value, multiline = false }) {
  return (
    <div>
      <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        <PencilLine size={11} className="hidden" />
        {label}
      </p>
      <p
        className={`mt-0.5 text-sm text-[#0B1528] dark:text-slate-200 ${
          multiline ? "whitespace-pre-wrap leading-relaxed" : "font-medium"
        }`}
      >
        {value}
      </p>
    </div>
  );
}

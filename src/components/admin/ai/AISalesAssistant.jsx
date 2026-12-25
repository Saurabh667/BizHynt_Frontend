import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  Bot,
  Check,
  Copy,
  ExternalLink,
  History,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  Pencil,
  PhoneCall,
  RefreshCw,
  Save,
  Sparkles,
  UserCog,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

import aiService from "../../../services/aiService";
import {
  AI_LANGUAGES,
  AI_LENGTHS,
  AI_TONES,
  buildEditPayload,
  buildGenerationPayload,
  buildMailtoUrl,
  buildWhatsAppUrl,
  formatUsageSummary,
  hasPreferenceChanges,
} from "../../../utils/aiSalesAssistant";
import SalesProfileModal from "./SalesProfileModal";

function formatResetTime(iso) {
  if (!iso) return "midnight IST";
  try {
    return new Date(iso).toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
      hour: "numeric",
      minute: "2-digit",
    }) + " IST";
  } catch {
    return "midnight IST";
  }
}

async function copyTextToClipboard(text, label) {
  try {
    await navigator.clipboard.writeText(text || "");
    toast.success(`${label} copied`);
    return true;
  } catch {
    toast.error("Unable to copy to clipboard");
    return false;
  }
}

export default function AISalesAssistant({ lead }) {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [usage, setUsage] = useState(null);
  const [profile, setProfile] = useState(null);
  const [messages, setMessages] = useState({ whatsapp: null, email: null, call: null });
  const [historyCount, setHistoryCount] = useState(0);

  const [selectedLanguage, setSelectedLanguage] = useState("English");
  const [selectedTone, setSelectedTone] = useState("Professional");
  const [selectedLength, setSelectedLength] = useState("Medium");
  const [savePrefsOnGenerate, setSavePrefsOnGenerate] = useState(false);

  const [generating, setGenerating] = useState(false);
  const [regeneratingChannel, setRegeneratingChannel] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [unsavedContent, setUnsavedContent] = useState(null);

  const [editingChannel, setEditingChannel] = useState(null);
  const [editDraft, setEditDraft] = useState({ subject: "", body: "" });
  const [savingEdit, setSavingEdit] = useState(false);
  const [copiedKey, setCopiedKey] = useState("");

  const [showProfileModal, setShowProfileModal] = useState(false);
  const [generateAfterProfileSave, setGenerateAfterProfileSave] = useState(false);

  const [showHistory, setShowHistory] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyItems, setHistoryItems] = useState([]);

  const syncPreferencesFromProfile = (prof) => {
    if (!prof) return;
    setSelectedLanguage(prof.preferredLanguage || "English");
    setSelectedTone(prof.preferredTone || "Professional");
    setSelectedLength(prof.preferredLength || "Medium");
    setSavePrefsOnGenerate(false);
  };

  useEffect(() => {
    if (!lead?.id) return;
    let active = true;

    // Strictly loads existing saved DB messages — NEVER triggers Groq on page load.
    aiService
      .getLeadMessages(lead.id)
      .then((res) => {
        if (!active) return;
        setErrorMsg("");
        setUnsavedContent(null);
        setEditingChannel(null);
        setShowHistory(false);
        setHistoryItems([]);
        setMessages(res.messages || { whatsapp: null, email: null, call: null });
        setUsage(res.usage || null);
        setHistoryCount(Number(res.historyCount || 0));
        if (res.profile) {
          setProfile(res.profile);
          syncPreferencesFromProfile(res.profile);
        } else {
          setProfile(null);
        }
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err.response?.data?.message || "Failed to load AI Sales Assistant.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [lead?.id]);

  const prefsModified = useMemo(
    () =>
      hasPreferenceChanges(profile, {
        language: selectedLanguage,
        tone: selectedTone,
        length: selectedLength,
      }),
    [profile, selectedLanguage, selectedTone, selectedLength]
  );

  const usageSummary = useMemo(() => formatUsageSummary(usage), [usage]);
  const hasAnyMessage = Boolean(messages.whatsapp || messages.email || messages.call);
  const isEligible = !usageSummary.isLocked;
  const isLimitReached = isEligible && usageSummary.limitReached;
  const isGlobalUnavailable = Boolean(isEligible && usage?.globalAvailable === false);
  const generationDisabled =
    generating || Boolean(regeneratingChannel) || isLimitReached || isGlobalUnavailable;

  const markCopied = async (key, text, label) => {
    const ok = await copyTextToClipboard(text, label);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? "" : prev)), 1800);
    }
  };

  const runGenerate = async (overrideProfile = null) => {
    const activeProfile = overrideProfile || profile;
    if (!activeProfile) {
      setGenerateAfterProfileSave(true);
      setShowProfileModal(true);
      return;
    }
    if (generationDisabled) return;

    setGenerating(true);
    setErrorMsg("");
    setUnsavedContent(null);
    setEditingChannel(null);

    try {
      const res = await aiService.generateLeadMessages(
        lead.id,
        buildGenerationPayload({
          profile: activeProfile,
          language: selectedLanguage,
          tone: selectedTone,
          length: selectedLength,
          savePrefsOnGenerate,
        })
      );
      setMessages(res.messages || { whatsapp: null, email: null, call: null });
      setUsage(res.usage || usage);
      setHistoryCount((c) => c + 1);
      if (res.profile) {
        setProfile(res.profile);
        if (res.preferencesSaved) {
          syncPreferencesFromProfile(res.profile);
        }
      }
      toast.success("Personalized sales messages generated!");
      if (showHistory) {
        loadHistory();
      }
    } catch (err) {
      const data = err.response?.data || {};
      const msg = data.message || "Unable to generate AI messages right now.";
      setErrorMsg(msg);
      if (data.usage) setUsage(data.usage);
      if (data.code === "SALES_PROFILE_REQUIRED") {
        setGenerateAfterProfileSave(true);
        setShowProfileModal(true);
      } else if (data.code === "AI_STORAGE_FAILED" && data.unsavedContent) {
        setUnsavedContent(data.unsavedContent);
      } else {
        toast.error(msg);
      }
    } finally {
      setGenerating(false);
    }
  };

  const handleRegenerate = async (channel) => {
    if (!profile) {
      setGenerateAfterProfileSave(false);
      setShowProfileModal(true);
      return;
    }
    if (generationDisabled) return;

    setRegeneratingChannel(channel);
    setErrorMsg("");
    setUnsavedContent(null);
    if (editingChannel === channel) setEditingChannel(null);

    try {
      const res = await aiService.regenerateLeadMessage(
        lead.id,
        buildGenerationPayload({
          profile,
          language: selectedLanguage,
          tone: selectedTone,
          length: selectedLength,
          savePrefsOnGenerate,
          channel,
        })
      );
      if (res.messages) setMessages(res.messages);
      if (res.usage) setUsage(res.usage);
      if (res.profile) {
        setProfile(res.profile);
        if (res.preferencesSaved) {
          syncPreferencesFromProfile(res.profile);
        }
      }
      setHistoryCount((c) => c + 1);
      const label = channel === "call" ? "Calling script" : channel === "email" ? "Email" : "WhatsApp message";
      toast.success(`${label} regenerated`);
      if (showHistory) loadHistory();
    } catch (err) {
      const data = err.response?.data || {};
      const msg = data.message || "Failed to regenerate message.";
      setErrorMsg(msg);
      if (data.usage) setUsage(data.usage);
      if (data.code === "AI_STORAGE_FAILED" && data.unsavedContent) {
        setUnsavedContent(data.unsavedContent);
      } else {
        toast.error(msg);
      }
    } finally {
      setRegeneratingChannel(null);
    }
  };

  const startEdit = (channel) => {
    const msg = messages[channel];
    if (!msg) return;
    setEditingChannel(channel);
    setEditDraft({
      subject: channel === "email" ? msg.emailSubject || "" : "",
      body: msg.content || "",
    });
  };

  const handleSaveEdit = async (channel) => {
    const msg = messages[channel];
    if (!msg || savingEdit) return;
    const { error, payload } = buildEditPayload(channel, editDraft);
    if (error) {
      toast.error(error);
      return;
    }

    setSavingEdit(true);
    try {
      const res = await aiService.updateMessage(msg.id, payload);
      if (res.aiMessage) {
        setMessages((prev) => ({ ...prev, [channel]: res.aiMessage }));
      }
      setEditingChannel(null);
      toast.success("Changes saved (0 generations used)");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save edits");
    } finally {
      setSavingEdit(false);
    }
  };

  const loadHistory = async () => {
    setHistoryLoading(true);
    try {
      const res = await aiService.getLeadHistory(lead.id);
      setHistoryItems(res.history || []);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load generation history");
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleToggleHistory = () => {
    const next = !showHistory;
    setShowHistory(next);
    if (next && historyItems.length === 0) {
      loadHistory();
    }
  };

  const handleProfileSaved = (savedProfile, updatedUsage, { shouldGenerate }) => {
    setProfile(savedProfile);
    syncPreferencesFromProfile(savedProfile);
    if (updatedUsage) setUsage(updatedUsage);
    setGenerateAfterProfileSave(false);
    if (shouldGenerate && savedProfile) {
      toast("Sales profile ready. Click Generate Message to create outreach.");
    }
  };

  const leadPhone = lead?.whatsappNumber || lead?.phone || lead?.liveGoogleData?.phone || "";
  const leadEmail = lead?.email || "";

  if (loading) {
    return (
      <section className="data-card p-5 sm:p-6">
        <div className="flex items-center gap-3 text-sm text-slate-500">
          <Loader2 size={18} className="animate-spin text-[#2563EB]" />
          Loading AI Sales Assistant...
        </div>
      </section>
    );
  }

  // LOCKED VIEW FOR FREE / STARTER / EXPIRED / DISABLED USERS
  if (!isEligible) {
    const isExpired = usage?.reasonCode === "subscription_expired";
    const isDisabledByAdmin = usage?.reasonCode === "feature_disabled";

    return (
      <section
        className="data-card overflow-hidden border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6"
        data-testid="ai-assistant-locked"
      >
        <div className="mb-5 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B1528] text-white dark:bg-[#2563EB]">
            <Sparkles size={19} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[#0B1528] dark:text-white">
              AI Sales Assistant
            </h2>
            <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
              Generate personalized sales messages for this business using your business profile and the available lead information.
            </p>
          </div>
        </div>

        {/* Locked preview cards */}
        <div className="relative">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3" aria-hidden="true">
            {[
              {
                title: "WhatsApp Message",
                icon: MessageCircle,
                sample:
                  "Hi team, I noticed your business and wanted to share a quick idea on how we help similar businesses generate more qualified enquiries...",
              },
              {
                title: "Email Outreach",
                icon: Mail,
                sample:
                  "Subject: Quick idea for growing customer enquiries\n\nHello team, I came across your website and thought our services could add real value...",
              },
              {
                title: "Calling Script",
                icon: PhoneCall,
                sample:
                  "Opening: Hello, am I speaking with the right person regarding business growth?\n\nValue Prop: We help companies like yours save time and convert more leads...",
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="rounded-xl border border-slate-200 bg-slate-50/90 p-4 dark:border-slate-800 dark:bg-slate-950/70"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#0B1528] dark:text-white">
                      <Icon size={16} className="text-[#2563EB]" />
                      {card.title}
                    </div>
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      <Lock size={13} />
                    </span>
                  </div>
                  <p className="select-none whitespace-pre-line text-xs leading-relaxed text-slate-400 blur-[3px] dark:text-slate-500">
                    {card.sample}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex flex-col items-center rounded-2xl border border-[#2563EB]/20 bg-slate-50 px-5 py-7 text-center dark:border-[#2563EB]/30 dark:bg-[#0B1528]/60">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#2563EB]/10 text-[#2563EB]">
              <Lock size={21} />
            </div>
            <h3 className="text-lg font-bold text-[#0B1528] dark:text-white">
              {isDisabledByAdmin
                ? "AI Sales Assistant Is Temporarily Unavailable"
                : "Unlock Your AI Sales Assistant"}
            </h3>
            <p className="mt-2 max-w-xl text-sm text-slate-600 dark:text-slate-300">
              {isDisabledByAdmin
                ? usage?.restrictionMessage || "Please check back later."
                : "Turn your leads into potential customers with personalized WhatsApp messages, professional emails and ready-to-use calling scripts."}
            </p>
            {!isDisabledByAdmin && (
              <>
                <p className="mt-1.5 text-xs font-semibold text-[#2563EB]">
                  {isExpired
                    ? "Your previous plan has expired. Renew a Growth or Business plan to continue."
                    : "Available exclusively with Growth and Business plans."}
                </p>
                <button
                  type="button"
                  onClick={() => navigate("/admin/subscription")}
                  className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1d4ed8]"
                >
                  Upgrade Plan
                </button>
              </>
            )}
          </div>
        </div>
      </section>
    );
  }

  // ELIGIBLE VIEW (GROWTH & BUSINESS PLANS)
  const planLabel = usageSummary.label;
  const usedCount = usageSummary.used;
  const dailyLimit = usageSummary.dailyLimit;
  const remainingCount = usageSummary.remaining;
  const usagePct = usageSummary.percent;

  return (
    <>
      <section
        className="data-card border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900 sm:p-6"
        data-testid="ai-assistant-eligible"
      >
        {/* Header */}
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 dark:border-slate-800 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0B1528] text-white dark:bg-[#2563EB]">
              <Bot size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[#0B1528] dark:text-white">
                AI Sales Assistant
              </h2>
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                Generate personalized sales messages for this business using your business profile and the available lead information.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setGenerateAfterProfileSave(false);
                setShowProfileModal(true);
              }}
              className="btn-secondary !min-h-[2.25rem] !px-3.5 !py-1.5 text-xs"
            >
              <UserCog size={14} />
              {profile ? "Edit Sales Profile" : "Set Up Sales Profile"}
            </button>
            {historyCount > 0 && (
              <button
                type="button"
                onClick={handleToggleHistory}
                className="btn-secondary !min-h-[2.25rem] !px-3.5 !py-1.5 text-xs"
              >
                <History size={14} />
                {showHistory ? "Hide History" : `History (${historyCount})`}
              </button>
            )}
          </div>
        </div>

        {/* Daily Usage Summary */}
        <div className="mt-5 flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-xs font-bold uppercase tracking-wide text-[#0B1528] dark:text-white">
                AI Usage
              </span>
              <span className="text-sm font-semibold text-[#2563EB]">
                {planLabel}: {usedCount}/{dailyLimit} generations used today.
              </span>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {remainingCount} remaining
              </span>
            </div>
            <div className="mt-2 h-2 w-full max-w-md overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all ${
                  isLimitReached ? "bg-red-500" : "bg-[#2563EB]"
                }`}
                style={{ width: `${usagePct}%` }}
              />
            </div>
          </div>
          <p className="shrink-0 text-xs text-slate-500 dark:text-slate-400">
            Resets at {formatResetTime(usage?.resetAt)}
          </p>
        </div>

        {/* Settings Controls (Language, Tone Cards, Message Length) */}
        <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-3">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Preferred Language
              </label>
              <select
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
                aria-label="Preferred Language"
                className="field w-full"
              >
                {AI_LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-3">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Message Length
              </label>
              <select
                value={selectedLength}
                onChange={(e) => setSelectedLength(e.target.value)}
                aria-label="Message Length"
                className="field w-full"
              >
                {AI_LENGTHS.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.value}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[11px] text-slate-400">
                {AI_LENGTHS.find((l) => l.value === selectedLength)?.hint}
              </p>
            </div>

            <div className="lg:col-span-6">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Tone
              </label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {AI_TONES.map((t) => {
                  const active = selectedTone === t.value;
                  return (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setSelectedTone(t.value)}
                      title={t.description}
                      className={`rounded-xl border px-3 py-2 text-left transition ${
                        active
                          ? "border-[#2563EB] bg-[#2563EB] text-white"
                          : "border-slate-200 bg-slate-50 text-[#0B1528] hover:border-[#2563EB]/50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                      }`}
                    >
                      <p className="text-xs font-bold">{t.value}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {prefsModified && (
            <div className="mt-4 flex flex-wrap items-center gap-4 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs text-[#0B1528] dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-slate-200">
              <span className="font-semibold">Apply preference changes to:</span>
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="radio"
                  name={`ai-pref-scope-${lead.id}`}
                  checked={!savePrefsOnGenerate}
                  onChange={() => setSavePrefsOnGenerate(false)}
                  className="accent-[#2563EB]"
                />
                This generation only
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5">
                <input
                  type="radio"
                  name={`ai-pref-scope-${lead.id}`}
                  checked={savePrefsOnGenerate}
                  onChange={() => setSavePrefsOnGenerate(true)}
                  className="accent-[#2563EB]"
                />
                Update my saved default preference
              </label>
            </div>
          )}

          {/* Action Row */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {profile
                ? `Active profile: ${profile.businessName} (${selectedLanguage} · ${selectedTone} · ${selectedLength})`
                : "Complete your one-time Sales Profile to start generating personalized messages."}
            </p>
            <button
              type="button"
              disabled={generationDisabled}
              onClick={() => runGenerate()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {generating ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles size={16} />
                  {hasAnyMessage ? "Regenerate All (1 Credit)" : "Generate Message"}
                </>
              )}
            </button>
          </div>
        </div>

        {/* Status Alerts */}
        {isLimitReached && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <span>
              You&apos;ve reached your daily limit of {dailyLimit} generations on the {planLabel} plan. Generation resets at {formatResetTime(usage?.resetAt)}. Editing and copying saved messages remain free.
            </span>
          </div>
        )}

        {isGlobalUnavailable && !isLimitReached && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <span>
              AI generation has reached its daily platform capacity. Please try again later.
            </span>
          </div>
        )}

        {errorMsg && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Unsaved content rescue banner if Groq succeeded but DB save failed */}
        {unsavedContent && (
          <div className="mt-4 space-y-3 rounded-xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-500/40 dark:bg-amber-500/10">
            <p className="text-sm font-bold text-amber-900 dark:text-amber-200">
              Unsaved Generated Messages — Please copy before leaving
            </p>
            {unsavedContent.whatsapp && (
              <div className="rounded-lg bg-white p-3 text-xs dark:bg-slate-900">
                <div className="mb-1 flex items-center justify-between font-semibold">
                  <span>WhatsApp</span>
                  <button
                    type="button"
                    onClick={() => copyTextToClipboard(unsavedContent.whatsapp, "WhatsApp message")}
                    className="text-[#2563EB] hover:underline"
                  >
                    Copy
                  </button>
                </div>
                <p className="whitespace-pre-wrap">{unsavedContent.whatsapp}</p>
              </div>
            )}
            {unsavedContent.email && (
              <div className="rounded-lg bg-white p-3 text-xs dark:bg-slate-900">
                <div className="mb-1 flex items-center justify-between font-semibold">
                  <span>Email — {unsavedContent.email.subject}</span>
                  <button
                    type="button"
                    onClick={() =>
                      copyTextToClipboard(
                        `Subject: ${unsavedContent.email.subject}\n\n${unsavedContent.email.body}`,
                        "Email"
                      )
                    }
                    className="text-[#2563EB] hover:underline"
                  >
                    Copy
                  </button>
                </div>
                <p className="whitespace-pre-wrap">{unsavedContent.email.body}</p>
              </div>
            )}
            {unsavedContent.calling_script && (
              <div className="rounded-lg bg-white p-3 text-xs dark:bg-slate-900">
                <div className="mb-1 flex items-center justify-between font-semibold">
                  <span>Calling Script</span>
                  <button
                    type="button"
                    onClick={() => copyTextToClipboard(unsavedContent.calling_script, "Calling script")}
                    className="text-[#2563EB] hover:underline"
                  >
                    Copy
                  </button>
                </div>
                <p className="whitespace-pre-wrap">{unsavedContent.calling_script}</p>
              </div>
            )}
          </div>
        )}

        {/* Three Message Cards */}
        <div className="mt-6 grid grid-cols-1 gap-4 xl:grid-cols-3">
          {/* WhatsApp Card */}
          <MessageCard
            title="WhatsApp"
            icon={MessageCircle}
            msg={messages.whatsapp}
            isEditing={editingChannel === "whatsapp"}
            isRegenerating={regeneratingChannel === "whatsapp"}
            disabledActions={generationDisabled}
            copiedKey={copiedKey}
            savingEdit={savingEdit}
            editDraft={editDraft}
            onEditDraftChange={setEditDraft}
            onStartEdit={() => startEdit("whatsapp")}
            onCancelEdit={() => setEditingChannel(null)}
            onSaveEdit={() => handleSaveEdit("whatsapp")}
            onRegenerate={() => handleRegenerate("whatsapp")}
            onCopyBody={() => markCopied("wa_body", messages.whatsapp?.content, "WhatsApp message")}
            openAction={
              messages.whatsapp && buildWhatsAppUrl(leadPhone, messages.whatsapp.content) ? (
                <a
                  href={buildWhatsAppUrl(leadPhone, messages.whatsapp.content)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B1528] transition hover:border-[#2563EB] hover:text-[#2563EB] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <ExternalLink size={12} />
                  Open WhatsApp
                </a>
              ) : null
            }
          />

          {/* Email Card */}
          <MessageCard
            title="Email"
            icon={Mail}
            isEmail
            msg={messages.email}
            isEditing={editingChannel === "email"}
            isRegenerating={regeneratingChannel === "email"}
            disabledActions={generationDisabled}
            copiedKey={copiedKey}
            savingEdit={savingEdit}
            editDraft={editDraft}
            onEditDraftChange={setEditDraft}
            onStartEdit={() => startEdit("email")}
            onCancelEdit={() => setEditingChannel(null)}
            onSaveEdit={() => handleSaveEdit("email")}
            onRegenerate={() => handleRegenerate("email")}
            onCopySubject={() =>
              markCopied("email_subject", messages.email?.emailSubject, "Email subject")
            }
            onCopyBody={() => markCopied("email_body", messages.email?.content, "Email body")}
            openAction={
              messages.email &&
              buildMailtoUrl(leadEmail, messages.email.emailSubject, messages.email.content) ? (
                <a
                  href={buildMailtoUrl(leadEmail, messages.email.emailSubject, messages.email.content)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B1528] transition hover:border-[#2563EB] hover:text-[#2563EB] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <ExternalLink size={12} />
                  Open Email
                </a>
              ) : null
            }
          />

          {/* Calling Script Card */}
          <MessageCard
            title="Calling Script"
            icon={PhoneCall}
            msg={messages.call}
            isEditing={editingChannel === "call"}
            isRegenerating={regeneratingChannel === "call"}
            disabledActions={generationDisabled}
            copiedKey={copiedKey}
            savingEdit={savingEdit}
            editDraft={editDraft}
            onEditDraftChange={setEditDraft}
            onStartEdit={() => startEdit("call")}
            onCancelEdit={() => setEditingChannel(null)}
            onSaveEdit={() => handleSaveEdit("call")}
            onRegenerate={() => handleRegenerate("call")}
            onCopyBody={() => markCopied("call_body", messages.call?.content, "Calling script")}
          />
        </div>

        {/* Generation History */}
        {showHistory && (
          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <h3 className="mb-3 text-sm font-bold text-[#0B1528] dark:text-white">
              Generation History
            </h3>
            {historyLoading ? (
              <div className="flex items-center gap-2 py-4 text-xs text-slate-500">
                <Loader2 size={14} className="animate-spin" />
                Loading history...
              </div>
            ) : historyItems.length === 0 ? (
              <p className="text-xs text-slate-500">No generation history yet.</p>
            ) : (
              <div className="max-h-96 space-y-3 overflow-y-auto pr-1">
                {historyItems.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-[#0B1528] px-2 py-0.5 text-[10px] font-bold text-white dark:bg-[#2563EB]">
                          Generation #{item.generationNumber}
                        </span>
                        <span className="font-semibold capitalize text-slate-700 dark:text-slate-300">
                          {item.generationType === "regenerate"
                            ? `Regenerated ${item.regeneratedChannel}`
                            : "Full generation (All 3 channels)"}
                        </span>
                        <span className="text-slate-400">
                          {item.language} · {item.tone} · {item.length}
                        </span>
                      </div>
                      <span className="text-slate-400">
                        {item.createdAt
                          ? new Date(item.createdAt).toLocaleString("en-IN", {
                              timeZone: "Asia/Kolkata",
                              dateStyle: "medium",
                              timeStyle: "short",
                            })
                          : ""}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {(item.messages || []).map((m) => (
                        <div
                          key={m.id}
                          className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-950"
                        >
                          <div className="mb-1 flex items-center justify-between">
                            <span className="font-bold uppercase tracking-wide text-[#2563EB]">
                              {m.channel === "call" ? "Calling Script" : m.channel}
                              {m.isActive ? " (Active)" : ""}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                copyTextToClipboard(
                                  m.channel === "email"
                                    ? `Subject: ${m.emailSubject}\n\n${m.content}`
                                    : m.content,
                                  "Saved message"
                                )
                              }
                              className="font-semibold text-slate-500 hover:text-[#2563EB]"
                            >
                              Copy
                            </button>
                          </div>
                          {m.channel === "email" && m.emailSubject && (
                            <p className="mb-1 font-semibold text-[#0B1528] dark:text-slate-200">
                              Subject: {m.emailSubject}
                            </p>
                          )}
                          <p className="whitespace-pre-wrap text-slate-600 dark:text-slate-300">
                            {m.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      <SalesProfileModal
        key={showProfileModal ? `open-${profile?.id || "new"}-${profile?.updatedAt || ""}` : "closed"}
        isOpen={showProfileModal}
        onClose={() => {
          setShowProfileModal(false);
          setGenerateAfterProfileSave(false);
        }}
        initialProfile={profile}
        generateAfterSave={generateAfterProfileSave}
        onSaved={handleProfileSaved}
      />
    </>
  );
}

function MessageCard({
  title,
  icon: Icon,
  isEmail = false,
  msg,
  isEditing,
  isRegenerating,
  disabledActions,
  copiedKey,
  savingEdit,
  editDraft,
  onEditDraftChange,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onRegenerate,
  onCopySubject,
  onCopyBody,
  openAction = null,
}) {
  const bodyCopyKey = isEmail ? "email_body" : title === "WhatsApp" ? "wa_body" : "call_body";

  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2563EB]/10 text-[#2563EB]">
            <Icon size={16} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#0B1528] dark:text-white">{title}</h3>
            {msg && (
              <p className="text-[11px] text-slate-400">
                v{msg.generationNumber} · {msg.tone}
                {msg.isEdited ? " · Edited" : ""}
              </p>
            )}
          </div>
        </div>
        {msg && !isEditing && (
          <button
            type="button"
            disabled={disabledActions || isRegenerating}
            onClick={onRegenerate}
            title={`Regenerate ${title}`}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-[#2563EB] hover:text-[#2563EB] disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            <RefreshCw size={12} className={isRegenerating ? "animate-spin" : ""} />
            {isRegenerating ? "..." : "Regenerate"}
          </button>
        )}
      </div>

      {!msg ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center dark:border-slate-700">
          <Icon size={20} className="mb-2 text-slate-300 dark:text-slate-600" />
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            No {title.toLowerCase()} generated yet.
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Click &ldquo;Generate Message&rdquo; above to create all three outputs at once.
          </p>
        </div>
      ) : isEditing ? (
        <div className="flex flex-1 flex-col space-y-2.5">
          {isEmail && (
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Subject
              </label>
              <input
                type="text"
                value={editDraft.subject}
                onChange={(e) => onEditDraftChange((d) => ({ ...d, subject: e.target.value }))}
                className="field w-full text-xs"
              />
            </div>
          )}
          <div className="flex-1">
            <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              {isEmail ? "Body" : "Message"}
            </label>
            <textarea
              rows={8}
              value={editDraft.body}
              onChange={(e) => onEditDraftChange((d) => ({ ...d, body: e.target.value }))}
              className="field w-full resize-y text-xs leading-relaxed"
            />
          </div>
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              disabled={savingEdit}
              onClick={onCancelEdit}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              <X size={12} />
              Cancel
            </button>
            <button
              type="button"
              disabled={savingEdit}
              onClick={onSaveEdit}
              className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-50"
            >
              {savingEdit ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
              Save
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col">
          {isEmail && msg.emailSubject && (
            <div className="mb-2 rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Subject
              </p>
              <p className="mt-0.5 text-xs font-semibold text-[#0B1528] dark:text-slate-100">
                {msg.emailSubject}
              </p>
            </div>
          )}

          <div className="flex-1 rounded-lg border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <p className="whitespace-pre-wrap break-words">{msg.content}</p>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {isEmail && (
              <button
                type="button"
                onClick={onCopySubject}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B1528] transition hover:border-[#2563EB] hover:text-[#2563EB] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                {copiedKey === "email_subject" ? <Check size={12} /> : <Copy size={12} />}
                Copy Subject
              </button>
            )}
            <button
              type="button"
              onClick={onCopyBody}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B1528] transition hover:border-[#2563EB] hover:text-[#2563EB] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              {copiedKey === bodyCopyKey ? <Check size={12} /> : <Copy size={12} />}
              {isEmail ? "Copy Body" : title === "Calling Script" ? "Copy Script" : "Copy"}
            </button>
            <button
              type="button"
              onClick={onStartEdit}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B1528] transition hover:border-[#2563EB] hover:text-[#2563EB] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <Pencil size={12} />
              Edit
            </button>
            {openAction}
          </div>
        </div>
      )}
    </div>
  );
}

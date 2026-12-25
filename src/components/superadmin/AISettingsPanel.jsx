import { useEffect, useState } from "react";
import { Activity, Bot, CheckCircle2, Loader2, RefreshCw, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";

import adminService from "../../services/adminService";
import StatCard from "../common/StatCard";

export default function AISettingsPanel() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [meta, setMeta] = useState({ apiKeyConfigured: false, todayGlobalUsage: null, updatedAt: null });
  const [form, setForm] = useState({
    isEnabled: true,
    growthDailyLimit: "10",
    businessDailyLimit: "15",
    globalDailyLimit: "80",
    globalRpmLimit: "8",
    modelName: "openai/gpt-oss-120b",
  });

  const applyConfig = (cfg) => {
    if (!cfg) return;
    setForm({
      isEnabled: Boolean(cfg.isEnabled),
      growthDailyLimit: String(cfg.growthDailyLimit ?? 10),
      businessDailyLimit: String(cfg.businessDailyLimit ?? 15),
      globalDailyLimit: String(cfg.globalDailyLimit ?? 80),
      globalRpmLimit: String(cfg.globalRpmLimit ?? 8),
      modelName: cfg.modelName || "openai/gpt-oss-120b",
    });
    setMeta({
      apiKeyConfigured: Boolean(cfg.apiKeyConfigured),
      todayGlobalUsage: cfg.todayGlobalUsage || null,
      updatedAt: cfg.updatedAt || null,
    });
  };

  const loadConfig = async () => {
    setLoading(true);
    try {
      const res = await adminService.getAdminAIConfig();
      applyConfig(res?.config);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to load AI Sales Assistant settings");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    adminService
      .getAdminAIConfig()
      .then((res) => {
        if (active) applyConfig(res?.config);
      })
      .catch((err) => {
        if (active) {
          toast.error(err.response?.data?.message || "Failed to load AI Sales Assistant settings");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const res = await adminService.updateAdminAIConfig({
        isEnabled: form.isEnabled,
        growthDailyLimit: Number(form.growthDailyLimit),
        businessDailyLimit: Number(form.businessDailyLimit),
        globalDailyLimit: Number(form.globalDailyLimit),
        globalRpmLimit: Number(form.globalRpmLimit),
        modelName: form.modelName.trim(),
      });
      applyConfig(res?.config);
      toast.success(res?.message || "AI Sales Assistant settings saved.");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save AI Sales Assistant settings");
    } finally {
      setSaving(false);
    }
  };

  const usage = meta.todayGlobalUsage || {};

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatCard
          title="Global Requests Today"
          value={loading ? "..." : `${usage.requestsUsed ?? 0} / ${form.globalDailyLimit}`}
          description={`${usage.requestsRemaining ?? 0} remaining before IST midnight`}
          icon={Activity}
        />
        <StatCard
          title="Tokens Used Today"
          value={loading ? "..." : Number(usage.tokensUsed || 0).toLocaleString("en-IN")}
          description={`${usage.lastMinuteRequests ?? 0} req in last 60s`}
          icon={Bot}
        />
        <StatCard
          title="Groq API Key Status"
          value={loading ? "..." : meta.apiKeyConfigured ? "Configured" : "Missing"}
          description="Stored in backend environment only"
          icon={ShieldCheck}
        />
      </div>

      <section className="data-card p-5 sm:p-6">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#0B1528] dark:text-white">
              AI Sales Assistant Controls
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Manage daily generation quotas, global Groq safety limits, and active model name. The Groq API key is never shown or returned by the API.
            </p>
          </div>
          <button
            type="button"
            onClick={loadConfig}
            disabled={loading}
            className="btn-secondary !min-h-[2rem] !px-3 !py-1 text-xs"
          >
            <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
            <Loader2 size={16} className="animate-spin" />
            Loading AI configuration...
          </div>
        ) : (
          <form onSubmit={handleSave} className="space-y-5">
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
              <div>
                <p className="text-sm font-semibold text-[#0B1528] dark:text-white">
                  Enable AI Sales Assistant
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  When disabled, no user can trigger new Groq API generations.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold">
                <input
                  type="checkbox"
                  checked={form.isEnabled}
                  onChange={(e) => setForm((p) => ({ ...p, isEnabled: e.target.checked }))}
                  className="h-4 w-4 accent-[#2563EB]"
                />
                {form.isEnabled ? "Enabled" : "Disabled"}
              </label>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Growth Daily Limit
                </label>
                <input
                  type="number"
                  min="0"
                  max="10000"
                  required
                  value={form.growthDailyLimit}
                  onChange={(e) => setForm((p) => ({ ...p, growthDailyLimit: e.target.value }))}
                  className="field w-full"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Business Daily Limit
                </label>
                <input
                  type="number"
                  min="0"
                  max="10000"
                  required
                  value={form.businessDailyLimit}
                  onChange={(e) => setForm((p) => ({ ...p, businessDailyLimit: e.target.value }))}
                  className="field w-full"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Global Daily Limit
                </label>
                <input
                  type="number"
                  min="1"
                  max="100000"
                  required
                  value={form.globalDailyLimit}
                  onChange={(e) => setForm((p) => ({ ...p, globalDailyLimit: e.target.value }))}
                  className="field w-full"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Global RPM Limit
                </label>
                <input
                  type="number"
                  min="1"
                  max="1000"
                  required
                  value={form.globalRpmLimit}
                  onChange={(e) => setForm((p) => ({ ...p, globalRpmLimit: e.target.value }))}
                  className="field w-full"
                />
              </div>
            </div>

            <div className="max-w-md">
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Active Groq Model
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={form.modelName}
                onChange={(e) => setForm((p) => ({ ...p, modelName: e.target.value }))}
                placeholder="openai/gpt-oss-120b"
                className="field w-full"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <p className="text-xs text-slate-400">
                Free &amp; Starter plans are always limited to 0 generations/day.
              </p>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#1d4ed8] disabled:opacity-50"
              >
                {saving ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />}
                {saving ? "Saving..." : "Save AI Settings"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

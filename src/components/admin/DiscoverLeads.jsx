import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  MapPin,
  Phone,
  Mail,
  Globe,
  Star,
  ExternalLink,
  Plus,
  Check,
  Eye,
  Compass,
  AlertTriangle,
  Loader2,
  Building2,
  Lock,
  Unlock,
  RotateCcw,
} from "lucide-react";
import toast from "react-hot-toast";

import leadService from "../../services/leadService";
import { getDomains } from "../../services/crmService";
import Modal from "../common/Modal";
import SelectField from "../common/SelectField";

function formatResetDate(iso) {
  if (!iso) return "Monday, 12:00 AM IST";
  try {
    return (
      new Date(iso).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }) + " IST"
    );
  } catch {
    return "Monday, 12:00 AM IST";
  }
}

export default function DiscoverLeads() {
  const [searchMode, setSearchMode] = useState("text"); // "text" | "nearby"
  const [filters, setFilters] = useState({
    businessName: "",
    category: "",
    city: "",
    state: "",
    location: "",
    lat: "",
    lng: "",
    radius: "5000",
  });

  const [domains, setDomains] = useState([]);
  const [selectedDomainId, setSelectedDomainId] = useState("auto");

  const [usage, setUsage] = useState({
    weekly_limit: 15,
    used: 0,
    remaining: 15,
    reset_at: null,
  });
  const [usageLoading, setUsageLoading] = useState(true);

  const [results, setResults] = useState([]);
  const [nextPageToken, setNextPageToken] = useState(null);
  const [searching, setSearching] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [searchError, setSearchError] = useState("");

  const [savingPlaceIds, setSavingPlaceIds] = useState({});
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [loadingSavedDetails, setLoadingSavedDetails] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      leadService.getWeeklyUsage(),
      getDomains().catch(() => ({ domains: [] })),
    ])
      .then(([usageRes, domRes]) => {
        if (!active) return;
        if (usageRes) {
          setUsage({
            weekly_limit: usageRes.weekly_limit ?? usageRes.limit ?? 15,
            used: usageRes.used ?? 0,
            remaining: usageRes.remaining ?? 0,
            reset_at: usageRes.reset_at ?? null,
          });
        }
        setDomains((domRes?.domains || []).filter((d) => d.isActive !== false));
      })
      .catch((error) => {
        if (!active) return;
        toast.error(error.response?.data?.message || "Failed to load weekly allowance");
      })
      .finally(() => {
        if (active) setUsageLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const buildSearchParams = (pageToken = null) => {
    const params = { pageSize: 10 };
    if (searchMode === "nearby") {
      params.mode = "nearby";
      params.lat = filters.lat.trim();
      params.lng = filters.lng.trim();
      params.radius = filters.radius || 5000;
      if (filters.category.trim()) params.category = filters.category.trim();
    } else {
      if (filters.businessName.trim()) params.businessName = filters.businessName.trim();
      if (filters.category.trim()) params.category = filters.category.trim();
      if (filters.city.trim()) params.city = filters.city.trim();
      if (filters.state.trim()) params.state = filters.state.trim();
      if (filters.location.trim()) params.location = filters.location.trim();
      if (pageToken) params.pageToken = pageToken;
    }
    return params;
  };

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    setSearchError("");

    if (searchMode === "nearby") {
      if (!filters.lat.trim() || !filters.lng.trim()) {
        setSearchError("Latitude and longitude are required for Nearby Search.");
        return;
      }
    } else {
      const hasAnyText = [
        filters.businessName,
        filters.category,
        filters.city,
        filters.state,
        filters.location,
      ].some((v) => v.trim());
      if (!hasAnyText) {
        setSearchError("Enter at least one search filter (business name, category, city, state, or location).");
        return;
      }
    }

    try {
      setSearching(true);
      setHasSearched(true);
      const data = await leadService.discoverLeads(buildSearchParams(null));
      setResults(data.results || []);
      setNextPageToken(data.nextPageToken || null);
      if (data.weekly_usage) {
        setUsage(data.weekly_usage);
      }
    } catch (error) {
      const msg = error.response?.data?.message || "Failed to search businesses. Please try again.";
      setSearchError(msg);
      toast.error(msg);
    } finally {
      setSearching(false);
    }
  };

  const handleLoadMore = async () => {
    if (!nextPageToken || loadingMore) return;
    try {
      setLoadingMore(true);
      const data = await leadService.discoverLeads(buildSearchParams(nextPageToken));
      const nextItems = data.results || [];
      setResults((prev) => {
        const seen = new Set(prev.map((p) => p.placeId).filter(Boolean));
        const merged = [...prev];
        for (const item of nextItems) {
          if (!item.placeId || !seen.has(item.placeId)) {
            merged.push(item);
            if (item.placeId) seen.add(item.placeId);
          }
        }
        return merged;
      });
      setNextPageToken(data.nextPageToken || null);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load more results");
    } finally {
      setLoadingMore(false);
    }
  };

  const handleSaveLead = async (place) => {
    const pid = place.placeId || place.name;
    if (place.isSaved || savingPlaceIds[pid]) return;

    if (usage.remaining <= 0) {
      toast.error("You have reached your weekly lead limit. Your allowance will reset on Monday.");
      return;
    }

    setSavingPlaceIds((prev) => ({ ...prev, [pid]: true }));
    try {
      const payload = {
        placeId: place.placeId,
        fetchPlaceDetails: true,
        domainTypeId: selectedDomainId !== "auto" ? Number(selectedDomainId) : undefined,
        enrichMode: "async",
      };
      const res = await leadService.saveDiscoveredLead(payload);
      if (res.weekly_usage) {
        setUsage((prev) => ({
          ...prev,
          weekly_limit: res.weekly_usage.limit ?? prev.weekly_limit,
          used: res.weekly_usage.used ?? prev.used,
          remaining: res.weekly_usage.remaining ?? prev.remaining,
          reset_at: res.weekly_usage.reset_at ?? prev.reset_at,
        }));
      }
      const unlockedLead = res.lead || null;
      setResults((prev) =>
        prev.map((item) =>
          item.placeId && item.placeId === place.placeId
            ? { ...item, isSaved: true, savedLeadId: res.lead_id, savedLead: unlockedLead }
            : item
        )
      );
      if (selectedPlace && selectedPlace.placeId === place.placeId) {
        setSelectedPlace((prev) =>
          prev ? { ...prev, isSaved: true, savedLeadId: res.lead_id, savedLead: unlockedLead } : prev
        );
      }
      toast.success("Lead saved and full details unlocked!");
    } catch (error) {
      const errStatus = error.response?.status;
      const resData = error.response?.data || {};
      if (resData.weekly_usage) {
        setUsage((prev) => ({
          ...prev,
          weekly_limit: resData.weekly_usage.limit ?? prev.weekly_limit,
          used: resData.weekly_usage.used ?? prev.used,
          remaining: resData.weekly_usage.remaining ?? prev.remaining,
        }));
      }
      if (errStatus === 409 || resData.already_exists) {
        toast("This lead is already in your CRM.", { icon: "ℹ️" });
        setResults((prev) =>
          prev.map((item) =>
            item.placeId && item.placeId === place.placeId
              ? { ...item, isSaved: true, savedLeadId: resData.lead_id || item.savedLeadId }
              : item
          )
        );
      } else if (errStatus === 429) {
        toast.error(
          resData.message || "You have reached your weekly lead limit. Your allowance will reset on Monday."
        );
      } else {
        toast.error(resData.message || "Failed to save lead");
      }
    } finally {
      setSavingPlaceIds((prev) => ({ ...prev, [pid]: false }));
    }
  };

  const handleOpenDetails = async (place) => {
    setSelectedPlace(place);
    if (!place.isSaved || place.savedLead || !place.placeId) {
      return;
    }
    try {
      setLoadingSavedDetails(true);
      const res = await leadService.getDiscoveredPlaceDetails(place.placeId);
      if (res?.lead) {
        setResults((prev) =>
          prev.map((item) =>
            item.placeId === place.placeId ? { ...item, savedLead: res.lead } : item
          )
        );
        setSelectedPlace((prev) =>
          prev && prev.placeId === place.placeId ? { ...prev, savedLead: res.lead } : prev
        );
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to load saved business details");
    } finally {
      setLoadingSavedDetails(false);
    }
  };

  const clearFilters = () => {
    setFilters({
      businessName: "",
      category: "",
      city: "",
      state: "",
      location: "",
      lat: "",
      lng: "",
      radius: "5000",
    });
    setSearchError("");
  };

  const limitTotal = Number(usage.weekly_limit || 0);
  const limitUsed = Number(usage.used || 0);
  const limitRemaining = Math.max(0, Number(usage.remaining ?? limitTotal - limitUsed));
  const progressPct = limitTotal > 0 ? Math.min(100, Math.round((limitUsed / limitTotal) * 100)) : 100;
  const isLimitExhausted = !usageLoading && limitRemaining <= 0;

  const unlocked = selectedPlace?.savedLead || null;
  const unlockedLive = unlocked?.liveGoogleData || null;

  return (
    <div className="page-shell w-full min-w-0">
      {/* Header */}
      <div className="page-header">
        <div>
          <div className="eyebrow">Lead Discovery</div>
          <h1 className="page-title">Discover Leads</h1>
          <p className="page-description">
            Preview businesses via Google Places and save qualified leads to unlock full contact details and CRM enrichment.
          </p>
        </div>

        <Link to="/admin/leads" className="btn-secondary">
          View My Leads
        </Link>
      </div>

      {/* Weekly Lead Allowance Card */}
      <section className="data-card border-l-4 border-l-[#2563EB] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#2563EB]">
              Weekly Lead Allowance
            </p>
            <div className="mt-2 flex flex-wrap items-baseline gap-x-5 gap-y-1">
              <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                <strong className="text-lg font-bold text-[#0B1528] dark:text-white">
                  {usageLoading ? "..." : limitTotal}
                </strong>{" "}
                Total Leads
              </span>
              <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                <strong className="text-lg font-bold text-[#2563EB]">
                  {usageLoading ? "..." : limitUsed}
                </strong>{" "}
                Used
              </span>
              <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                <strong
                  className={`text-lg font-bold ${
                    isLimitExhausted ? "text-red-600 dark:text-red-400" : "text-emerald-600 dark:text-emerald-400"
                  }`}
                >
                  {usageLoading ? "..." : limitRemaining}
                </strong>{" "}
                Remaining
              </span>
            </div>
          </div>

          <div className="w-full max-w-md space-y-1.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-slate-400">
              <span>
                Weekly Progress: {limitUsed}/{limitTotal}
              </span>
              <span>Resets: {formatResetDate(usage.reset_at)}</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  isLimitExhausted ? "bg-red-500" : "bg-[#2563EB]"
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {isLimitExhausted && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            <span>
              You have reached your weekly lead limit. Your allowance will reset on Monday.
            </span>
          </div>
        )}
      </section>

      {/* Search Form Card */}
      <form onSubmit={handleSearch} className="data-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
          <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800/60">
            <button
              type="button"
              onClick={() => setSearchMode("text")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                searchMode === "text"
                  ? "bg-[#0B1528] text-white dark:bg-[#2563EB]"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-300"
              }`}
            >
              Text Search
            </button>
            <button
              type="button"
              onClick={() => setSearchMode("nearby")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                searchMode === "nearby"
                  ? "bg-[#0B1528] text-white dark:bg-[#2563EB]"
                  : "text-slate-600 hover:text-slate-900 dark:text-slate-300"
              }`}
            >
              Nearby Search (Coordinates)
            </button>
          </div>

          <div className="w-full sm:w-64">
            <SelectField
              value={selectedDomainId}
              onChange={setSelectedDomainId}
              options={[
                { value: "auto", label: "Auto-assign Domain Type" },
                ...domains.map((d) => ({ value: String(d.id), label: d.name })),
              ]}
            />
          </div>
        </div>

        {searchMode === "text" ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Business Name / Keyword
              </label>
              <input
                value={filters.businessName}
                onChange={(e) => setFilters((f) => ({ ...f, businessName: e.target.value }))}
                placeholder="e.g. Dental Clinic, Café"
                className="field w-full"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Business Category
              </label>
              <input
                value={filters.category}
                onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
                placeholder="e.g. Marketing Agency"
                className="field w-full"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                City
              </label>
              <input
                value={filters.city}
                onChange={(e) => setFilters((f) => ({ ...f, city: e.target.value }))}
                placeholder="e.g. Mumbai, Austin"
                className="field w-full"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                State
              </label>
              <input
                value={filters.state}
                onChange={(e) => setFilters((f) => ({ ...f, state: e.target.value }))}
                placeholder="e.g. Maharashtra, Texas"
                className="field w-full"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Location / Area
              </label>
              <input
                value={filters.location}
                onChange={(e) => setFilters((f) => ({ ...f, location: e.target.value }))}
                placeholder="e.g. Bandra West, Downtown"
                className="field w-full"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Latitude
              </label>
              <input
                type="number"
                step="any"
                value={filters.lat}
                onChange={(e) => setFilters((f) => ({ ...f, lat: e.target.value }))}
                placeholder="e.g. 19.0760"
                className="field w-full"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Longitude
              </label>
              <input
                type="number"
                step="any"
                value={filters.lng}
                onChange={(e) => setFilters((f) => ({ ...f, lng: e.target.value }))}
                placeholder="e.g. 72.8777"
                className="field w-full"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Radius (meters)
              </label>
              <input
                type="number"
                min="100"
                max="50000"
                value={filters.radius}
                onChange={(e) => setFilters((f) => ({ ...f, radius: e.target.value }))}
                placeholder="5000"
                className="field w-full"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Place Type (optional)
              </label>
              <input
                value={filters.category}
                onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value }))}
                placeholder="e.g. restaurant, dentist"
                className="field w-full"
              />
            </div>
          </div>
        )}

        {searchError && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            {searchError}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={searching}
              className="btn-primary !bg-[#2563EB] hover:!bg-[#1d4ed8]"
            >
              {searching ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
              {searching ? "Searching..." : "Search Businesses"}
            </button>
            <button type="button" onClick={clearFilters} className="btn-secondary">
              <RotateCcw size={15} />
              Reset
            </button>
          </div>
          <span className="text-xs text-slate-400">
            Searching and viewing basic details do not consume weekly lead credits.
          </span>
        </div>
      </form>

      {/* Results Section */}
      <section className="space-y-4">
        {searching ? (
          <div className="data-card flex min-h-[14rem] flex-col items-center justify-center gap-3 p-8">
            <Loader2 size={28} className="animate-spin text-[#2563EB]" />
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              Searching Google Places...
            </p>
          </div>
        ) : !hasSearched ? (
          <div className="data-card empty-state">
            <Compass size={32} className="text-[#2563EB]" />
            <p className="text-base font-semibold text-slate-800 dark:text-slate-100">
              Ready to discover new business leads
            </p>
            <p className="max-w-md text-xs text-slate-500">
              Search businesses to preview category, location, and contact/website availability, then save a lead to unlock its full details.
            </p>
          </div>
        ) : results.length === 0 ? (
          <div className="data-card empty-state">
            <Building2 size={30} className="text-slate-400" />
            <p className="text-base font-semibold text-slate-800 dark:text-slate-100">
              No businesses found
            </p>
            <p className="max-w-md text-xs text-slate-500">
              Try broadening your location, category, or keywords. Empty searches do not use any weekly credits.
            </p>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Showing {results.length} discovered {results.length === 1 ? "business" : "businesses"}
              </p>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                Powered by Google
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {results.map((place, index) => {
                const pid = place.placeId || `${place.name}-${index}`;
                const isSaving = Boolean(savingPlaceIds[pid]);
                const isSaved = Boolean(place.isSaved);
                const saveDisabled = isSaved || isSaving || isLimitExhausted;
                const savedLead = place.savedLead || null;
                const savedLive = savedLead?.liveGoogleData || null;
                const locationText =
                  place.locationLabel || [place.city, place.state].filter(Boolean).join(", ");

                return (
                  <article
                    key={pid}
                    className="data-card flex flex-col justify-between p-5 transition hover:border-blue-300 dark:hover:border-blue-800"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate text-base font-bold text-[#0B1528] dark:text-white">
                            {place.name || "Unnamed Business"}
                          </h3>
                          {place.category && (
                            <span className="mt-1 inline-flex rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-[#2563EB] dark:bg-blue-500/10 dark:text-blue-300">
                              {place.category}
                            </span>
                          )}
                        </div>

                        {isSaved ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                            <Unlock size={12} />
                            Unlocked
                          </span>
                        ) : (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            <Lock size={12} />
                            Preview
                          </span>
                        )}
                      </div>

                      {/* Level 1 Preview vs Level 2 Unlocked Summary */}
                      <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                        <p className="flex items-center gap-2">
                          <MapPin size={14} className="shrink-0 text-slate-400" />
                          <span>{locationText || "Location unavailable"}</span>
                        </p>

                        {!isSaved ? (
                          <>
                            <p className="flex items-center gap-2">
                              <Globe size={14} className="shrink-0 text-slate-400" />
                              <span>
                                Website:{" "}
                                <strong className={place.hasWebsite ? "text-emerald-600 dark:text-emerald-400" : "text-slate-500"}>
                                  {place.hasWebsite ? "Available" : "Not Available"}
                                </strong>
                              </span>
                            </p>
                            <p className="flex items-center gap-2">
                              <Phone size={14} className="shrink-0 text-slate-400" />
                              <span>
                                Contact Number:{" "}
                                <strong className={place.hasPhone ? "text-emerald-600 dark:text-emerald-400" : "text-slate-500"}>
                                  {place.hasPhone ? "Available" : "Not Available"}
                                </strong>
                              </span>
                            </p>
                          </>
                        ) : savedLead ? (
                          <>
                            {(savedLead.phone || savedLive?.phone) && (
                              <p className="flex items-center gap-2">
                                <Phone size={14} className="shrink-0 text-slate-400" />
                                <span>{savedLead.phone || savedLive?.phone}</span>
                              </p>
                            )}
                            {savedLead.website && (
                              <p className="flex min-w-0 items-center gap-2">
                                <Globe size={14} className="shrink-0 text-slate-400" />
                                <a
                                  href={savedLead.website}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="truncate text-[#2563EB] hover:underline"
                                >
                                  {savedLead.website}
                                </a>
                              </p>
                            )}
                            {savedLead.email && (
                              <p className="flex items-center gap-2">
                                <Mail size={14} className="shrink-0 text-slate-400" />
                                <span className="truncate">{savedLead.email}</span>
                              </p>
                            )}
                            {savedLive?.googleRating != null && (
                              <p className="flex items-center gap-2">
                                <Star size={14} className="shrink-0 fill-amber-500 text-amber-500" />
                                <span>
                                  {savedLive.googleRating} ({savedLive.googleReviewCount ?? 0} reviews)
                                </span>
                              </p>
                            )}
                          </>
                        ) : (
                          <p className="text-emerald-700 dark:text-emerald-300">
                            Saved to your CRM. Click View Full Details or Open in My Leads.
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenDetails(place)}
                          className="btn-secondary !min-h-[2rem] !px-3 !py-1 text-xs"
                        >
                          <Eye size={14} />
                          {isSaved ? "View Full Details" : "View Basic Details"}
                        </button>
                        {place.googleMapsUrl && (
                          <a
                            href={place.googleMapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-secondary !min-h-[2rem] !px-2.5 !py-1 text-xs"
                            title="Open in Google Maps"
                          >
                            <ExternalLink size={14} />
                          </a>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        {isSaved && place.savedLeadId && (
                          <Link
                            to={`/admin/leads/${place.savedLeadId}`}
                            className="text-xs font-semibold text-[#2563EB] hover:underline"
                          >
                            Open in My Leads
                          </Link>
                        )}
                        <button
                          type="button"
                          disabled={saveDisabled}
                          onClick={() => handleSaveLead(place)}
                          className={
                            isSaved
                              ? "inline-flex min-h-[2rem] items-center gap-1.5 rounded-[10px] border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                              : "btn-primary !min-h-[2rem] !bg-[#2563EB] !px-3 !py-1 text-xs hover:!bg-[#1d4ed8]"
                          }
                        >
                          {isSaving ? (
                            <>
                              <Loader2 size={14} className="animate-spin" />
                              Saving...
                            </>
                          ) : isSaved ? (
                            <>
                              <Check size={14} />
                              Saved
                            </>
                          ) : (
                            <>
                              <Plus size={14} />
                              Save Lead
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {nextPageToken && (
              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  disabled={loadingMore}
                  onClick={handleLoadMore}
                  className="btn-secondary"
                >
                  {loadingMore ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      Loading more...
                    </>
                  ) : (
                    "Load More Results"
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {/* Details Modal: Basic Preview (Before Save) vs Full Business Details (After Save) */}
      <Modal
        isOpen={Boolean(selectedPlace)}
        onClose={() => setSelectedPlace(null)}
        title={selectedPlace?.name || "Business Details"}
        description={
          selectedPlace?.isSaved
            ? "Full Unlocked CRM & Google Business Details"
            : `${selectedPlace?.category || "Business"} — Basic Preview`
        }
        size="lg"
      >
        {selectedPlace && (
          <div className="space-y-5">
            {!selectedPlace.isSaved ? (
              <>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <DetailItem label="Business Name" value={selectedPlace.name} />
                  <DetailItem label="Category" value={selectedPlace.category} />
                  <DetailItem
                    label="City / Location"
                    value={
                      selectedPlace.locationLabel ||
                      [selectedPlace.city, selectedPlace.state, selectedPlace.country]
                        .filter(Boolean)
                        .join(", ") ||
                      null
                    }
                  />
                  <DetailItem
                    label="Website Availability"
                    value={selectedPlace.hasWebsite ? "Available" : "Not Available"}
                  />
                  <DetailItem
                    label="Contact Number Availability"
                    value={selectedPlace.hasPhone ? "Available" : "Not Available"}
                  />
                  <DetailItem label="Google Maps URL" value={selectedPlace.googleMapsUrl} isLink />
                </div>

                <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-slate-700 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-slate-200">
                  <Lock size={15} className="mt-0.5 shrink-0 text-[#2563EB]" />
                  <span>
                    Save this lead to your CRM to unlock phone number, website URL, full address, Google rating, review count, email discovery, social profiles, website analysis, and Lead Score.
                  </span>
                </div>
              </>
            ) : loadingSavedDetails ? (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
                <Loader2 size={18} className="animate-spin text-[#2563EB]" />
                Loading unlocked business details...
              </div>
            ) : unlocked ? (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <DetailItem label="Business Name" value={unlocked.name} />
                  <DetailItem label="Category" value={unlocked.primaryDomain || selectedPlace.category} />
                  <DetailItem label="Phone Number" value={unlocked.phone || unlockedLive?.phone} />
                  <DetailItem label="Website" value={unlocked.website} isLink />
                  <DetailItem
                    label="Complete Address"
                    value={unlocked.address || unlockedLive?.formattedAddress}
                  />
                  <DetailItem
                    label="City / State / Country"
                    value={[unlocked.city, unlocked.state, unlocked.country].filter(Boolean).join(", ") || null}
                  />
                  <DetailItem
                    label="Google Rating & Reviews"
                    value={
                      unlockedLive?.googleRating != null
                        ? `${unlockedLive.googleRating} (${unlockedLive.googleReviewCount ?? 0} reviews)`
                        : unlocked.googleRating != null
                          ? `${unlocked.googleRating} (${unlocked.googleReviewCount ?? 0} reviews)`
                          : null
                    }
                  />
                  <DetailItem label="Google Maps URL" value={unlocked.googleMapsUrl || unlockedLive?.googleMapsUrl} isLink />
                  <DetailItem label="Email" value={unlocked.email} />
                  <DetailItem label="Email Source / Count" value={unlocked.emailSource ? `${unlocked.emailSource} (${unlocked.emailCount ?? 1})` : null} />
                  <DetailItem label="Website Status" value={unlocked.websiteStatus} />
                  <DetailItem label="HTTPS / Mobile Responsive" value={[unlocked.https ? `HTTPS: ${unlocked.https}` : null, unlocked.mobileResponsive ? `Mobile: ${unlocked.mobileResponsive}` : null].filter(Boolean).join(" · ") || null} />
                  <DetailItem label="Page Speed" value={unlocked.pageSpeed} />
                  <DetailItem label="Outdated Indicators" value={unlocked.outdatedIndicators} />
                  <DetailItem label="Lead Score" value={unlocked.leadScore != null ? String(unlocked.leadScore) : null} />
                  <DetailItem label="Social Media Links" value={unlocked.socialMediaLinks} />
                  <DetailItem label="Enrichment Status" value={unlocked.enrichmentStatus} />
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                Lead is saved in your CRM. Open it in My Leads to view full details.
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
              <span className="text-xs text-slate-400">Powered by Google</span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedPlace(null)}
                  className="btn-secondary"
                >
                  Close
                </button>
                {selectedPlace.isSaved && selectedPlace.savedLeadId && (
                  <Link
                    to={`/admin/leads/${selectedPlace.savedLeadId}`}
                    className="btn-primary !bg-[#2563EB] hover:!bg-[#1d4ed8]"
                  >
                    Open in My Leads
                  </Link>
                )}
                {!selectedPlace.isSaved && (
                  <button
                    type="button"
                    disabled={
                      Boolean(savingPlaceIds[selectedPlace.placeId || selectedPlace.name]) ||
                      isLimitExhausted
                    }
                    onClick={() => handleSaveLead(selectedPlace)}
                    className="btn-primary !bg-[#2563EB] hover:!bg-[#1d4ed8]"
                  >
                    {savingPlaceIds[selectedPlace.placeId || selectedPlace.name] ? (
                      <>
                        <Loader2 size={15} className="animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Plus size={15} />
                        Save Lead
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function DetailItem({ label, value, isLink = false }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      {value ? (
        isLink ? (
          <a
            href={value}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 block truncate text-sm font-medium text-[#2563EB] hover:underline"
          >
            {value}
          </a>
        ) : (
          <p className="mt-1 break-words text-sm font-medium text-slate-800 dark:text-slate-200">{value}</p>
        )
      ) : (
        <p className="mt-1 text-sm text-slate-400">Not available</p>
      )}
    </div>
  );
}

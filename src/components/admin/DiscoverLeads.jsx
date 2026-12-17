import { useEffect, useMemo, useRef, useState } from "react";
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
  BookmarkCheck,
  Sparkles,
} from "lucide-react";
import toast from "react-hot-toast";

import leadService from "../../services/leadService";
import creditService from "../../services/creditService";
import { getDomains } from "../../services/crmService";
import useAuthStore from "../../store/authStore";
import Modal from "../common/Modal";
import SelectField from "../common/SelectField";
import { useBatchEnrichmentPolling } from "../../hooks/useBatchEnrichmentPolling";
import {
  applyBatchEnrichmentResultToPlace,
  applyBatchEnrichmentResultsToPlaces,
  createPostEnrichmentHydrator,
  extractPendingLeadIds,
  getContactPhoneInfo,
  isEnrichmentActive,
  mergeHydratedLeadsIntoPlaces,
} from "../../utils/enrichmentPolling";

function makeRequestId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `req_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

const DEFAULT_WALLET = {
  searchCredits: { available: 0, consumed: 0, allocated: 0, isLow: false, isExhausted: false },
  saveCredits: { available: 0, consumed: 0, allocated: 0, isLow: false, isExhausted: false },
};

function readCachedDiscoverState(storageKey) {
  try {
    const raw = sessionStorage.getItem(storageKey);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function DiscoverLeads() {
  const user = useAuthStore((s) => s.user);
  const storageKey = user?.id ? `bizhynt_discover_state_${user.id}` : "bizhynt_discover_state";
  const initialCache = readCachedDiscoverState(storageKey);

  const [searchMode, setSearchMode] = useState(initialCache?.searchMode || "text"); // "text" | "nearby"
  const [filters, setFilters] = useState(
    initialCache?.filters || {
      businessName: "",
      category: "",
      city: "",
      state: "",
      location: "",
      lat: "",
      lng: "",
      radius: "5000",
    }
  );

  const [domains, setDomains] = useState([]);
  const [selectedDomainId, setSelectedDomainId] = useState("auto");

  const [wallet, setWallet] = useState(DEFAULT_WALLET);
  const [walletLoading, setWalletLoading] = useState(true);

  const [results, setResults] = useState(
    Array.isArray(initialCache?.results) ? initialCache.results : []
  );
  const [nextPageToken, setNextPageToken] = useState(initialCache?.nextPageToken ?? null);
  const [searching, setSearching] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasSearched, setHasSearched] = useState(Boolean(initialCache?.hasSearched));
  const [searchError, setSearchError] = useState("");

  const [savingPlaceIds, setSavingPlaceIds] = useState({});
  const [selectedPlaceIds, setSelectedPlaceIds] = useState([]);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [bulkSaveSummary, setBulkSaveSummary] = useState(null);
  const [selectedPlace, setSelectedPlace] = useState(null);
  const [loadingSavedDetails, setLoadingSavedDetails] = useState(false);

  useEffect(() => {
    try {
      if (hasSearched) {
        sessionStorage.setItem(
          storageKey,
          JSON.stringify({ searchMode, filters, results, nextPageToken, hasSearched })
        );
      }
    } catch {
      // ignore storage quota errors
    }
  }, [storageKey, searchMode, filters, results, nextPageToken, hasSearched]);

  useEffect(() => {
    let active = true;
    Promise.all([
      creditService.getWallet(),
      getDomains().catch(() => ({ domains: [] })),
    ])
      .then(([walletRes, domRes]) => {
        if (!active) return;
        if (walletRes?.wallet) {
          setWallet(walletRes.wallet);
        }
        setDomains((domRes?.domains || []).filter((d) => d.isActive !== false));
      })
      .catch((error) => {
        if (!active) return;
        toast.error(error.response?.data?.message || "Failed to load credit wallet");
      })
      .finally(() => {
        if (active) setWalletLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const buildSearchParams = (pageToken = null, searchRequestId = null) => {
    const params = { pageSize: 20 };
    if (searchRequestId) params.searchRequestId = searchRequestId;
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

  const searchCredits = wallet?.searchCredits || DEFAULT_WALLET.searchCredits;
  const saveCredits = wallet?.saveCredits || DEFAULT_WALLET.saveCredits;
  const isSearchExhausted = !walletLoading && Number(searchCredits.available || 0) <= 0;
  const isSaveExhausted = !walletLoading && Number(saveCredits.available || 0) <= 0;

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    setSearchError("");

    if (isSearchExhausted) {
      const msg = "Search Credits exhausted. Upgrade your plan to run new searches.";
      setSearchError(msg);
      toast.error(msg);
      return;
    }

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
      setSelectedPlaceIds([]);
      setBulkSaveSummary(null);
      const reqId = makeRequestId();
      const data = await leadService.discoverLeads(buildSearchParams(null, reqId));
      setResults(data.results || []);
      setNextPageToken(data.nextPageToken || null);
      if (data.wallet) {
        setWallet(data.wallet);
      }
    } catch (error) {
      const resData = error.response?.data || {};
      if (resData.wallet) {
        setWallet(resData.wallet);
      }
      const msg = resData.message || "Failed to search businesses. Please try again.";
      setSearchError(msg);
      toast.error(msg);
    } finally {
      setSearching(false);
    }
  };

  const handleLoadMore = async () => {
    if (!nextPageToken || loadingMore || isSearchExhausted) return;
    try {
      setLoadingMore(true);
      const reqId = makeRequestId();
      const data = await leadService.discoverLeads(buildSearchParams(nextPageToken, reqId));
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
      if (data.wallet) {
        setWallet(data.wallet);
      }
    } catch (error) {
      const resData = error.response?.data || {};
      if (resData.wallet) setWallet(resData.wallet);
      toast.error(resData.message || "Failed to load more results");
    } finally {
      setLoadingMore(false);
    }
  };

  const pendingEnrichmentLeadIds = useMemo(
    () => extractPendingLeadIds(results),
    [results]
  );

  const enrichmentHydratorRef = useRef(null);
  useEffect(() => {
    const hydrator = createPostEnrichmentHydrator({
      fetchLeadDetails: (lid) => leadService.getLeadById(lid, { refreshGoogle: false }),
      onHydrated: (hydratedLeads) => {
        const byId = new Map(hydratedLeads.map((item) => [Number(item.id), item]));
        setResults((prev) => mergeHydratedLeadsIntoPlaces(prev, byId));
        setSelectedPlace((prev) => {
          if (!prev?.savedLeadId) return prev;
          const fresh = byId.get(Number(prev.savedLeadId));
          if (!fresh) return prev;
          const [updated] = mergeHydratedLeadsIntoPlaces(
            [prev],
            new Map([[Number(prev.savedLeadId), fresh]])
          );
          return updated || prev;
        });
      },
    });
    enrichmentHydratorRef.current = hydrator;
    return () => {
      hydrator.dispose();
    };
  }, []);

  useEffect(() => {
    if (pendingEnrichmentLeadIds.length > 0) {
      enrichmentHydratorRef.current?.resetLeadIds(pendingEnrichmentLeadIds);
    }
  }, [pendingEnrichmentLeadIds]);

  useBatchEnrichmentPolling(pendingEnrichmentLeadIds, (batchResults) => {
    setResults((prev) => applyBatchEnrichmentResultsToPlaces(prev, batchResults));
    setSelectedPlace((prev) => applyBatchEnrichmentResultToPlace(prev, batchResults));
    enrichmentHydratorRef.current?.hydrateFromBatchResults(batchResults);
  });

  const handleSaveLead = async (place) => {
    const pid = place.placeId || place.name;
    if (place.isSaved || savingPlaceIds[pid]) return;

    if (isSaveExhausted) {
      toast.error("Save Credits exhausted. Upgrade to Pro to save more leads.");
      return;
    }

    setSavingPlaceIds((prev) => ({ ...prev, [pid]: true }));
    try {
      const payload = {
        placeId: place.placeId,
        name: place.name,
        category: place.category,
        city: place.city,
        state: place.state,
        country: place.country,
        fetchPlaceDetails: false,
        domainTypeId: selectedDomainId !== "auto" ? Number(selectedDomainId) : undefined,
        enrichMode: "async",
      };
      const res = await leadService.saveDiscoveredLead(payload);
      if (res.wallet) {
        setWallet(res.wallet);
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
      toast.success("Lead saved (1 Save Credit used) and full details unlocked!");
    } catch (error) {
      const errStatus = error.response?.status;
      const resData = error.response?.data || {};
      if (resData.wallet) {
        setWallet(resData.wallet);
      }
      if (errStatus === 409 || resData.already_exists) {
        toast("This lead is already in your CRM (0 Save Credits used).", { icon: "ℹ️" });
        setResults((prev) =>
          prev.map((item) =>
            item.placeId && item.placeId === place.placeId
              ? { ...item, isSaved: true, savedLeadId: resData.lead_id || item.savedLeadId }
              : item
          )
        );
      } else if (errStatus === 402 || errStatus === 429) {
        toast.error(
          resData.message || "Save Credits exhausted. Upgrade your plan to save more leads."
        );
      } else {
        toast.error(resData.message || "Failed to save lead");
      }
    } finally {
      setSavingPlaceIds((prev) => ({ ...prev, [pid]: false }));
    }
  };

  const toggleSelectPlace = (placeId) => {
    if (!placeId || bulkSaving) return;
    setSelectedPlaceIds((prev) =>
      prev.includes(placeId) ? prev.filter((id) => id !== placeId) : [...prev, placeId]
    );
  };

  const selectablePlaces = results.filter((item) => !item.isSaved && Boolean(item.placeId));
  const selectedPlaceCount = selectedPlaceIds.length;
  const allSelectableSelected =
    selectablePlaces.length > 0 &&
    selectablePlaces.every((item) => selectedPlaceIds.includes(item.placeId));

  const handleToggleSelectAllUnsaved = () => {
    if (bulkSaving) return;
    if (allSelectableSelected) {
      setSelectedPlaceIds([]);
    } else {
      setSelectedPlaceIds(selectablePlaces.map((item) => item.placeId));
    }
  };

  const handleClearSelection = () => {
    if (bulkSaving) return;
    setSelectedPlaceIds([]);
  };

  const applyBulkSaveResponse = (resData) => {
    if (resData?.wallet) {
      setWallet(resData.wallet);
    }
    const items = Array.isArray(resData?.results) ? resData.results : [];
    const byPlaceId = new Map();
    const resolvedIds = new Set();

    items.forEach((entry) => {
      if (entry?.place_id) {
        byPlaceId.set(entry.place_id, entry);
        if (entry.status === "saved" || entry.status === "duplicate") {
          resolvedIds.add(entry.place_id);
        }
      }
    });

    if (byPlaceId.size > 0) {
      setResults((prev) =>
        prev.map((item) => {
          const match = item.placeId ? byPlaceId.get(item.placeId) : null;
          if (!match) return item;
          if (match.status === "saved" || match.status === "duplicate") {
            return {
              ...item,
              isSaved: true,
              savedLeadId: match.lead_id || item.savedLeadId,
              savedLead: match.lead || item.savedLead || null,
            };
          }
          return item;
        })
      );
      if (selectedPlace?.placeId && byPlaceId.has(selectedPlace.placeId)) {
        const modalMatch = byPlaceId.get(selectedPlace.placeId);
        if (modalMatch.status === "saved" || modalMatch.status === "duplicate") {
          setSelectedPlace((prev) =>
            prev
              ? {
                  ...prev,
                  isSaved: true,
                  savedLeadId: modalMatch.lead_id || prev.savedLeadId,
                  savedLead: modalMatch.lead || prev.savedLead || null,
                }
              : prev
          );
        }
      }
    }

    if (resolvedIds.size > 0) {
      setSelectedPlaceIds((prev) => prev.filter((id) => !resolvedIds.has(id)));
    }
  };

  const handleBulkSave = async () => {
    if (bulkSaving || selectedPlaceCount === 0) return;

    if (isSaveExhausted) {
      toast.error("Save Credits exhausted. Upgrade to Pro to save more leads.");
      return;
    }

    const chosenPlaces = results.filter(
      (item) => !item.isSaved && item.placeId && selectedPlaceIds.includes(item.placeId)
    );
    if (chosenPlaces.length === 0) return;

    setBulkSaving(true);
    setBulkSaveSummary(null);
    try {
      const payload = {
        leads: chosenPlaces.map((place) => ({
          place_id: place.placeId,
          name: place.name,
          category: place.category,
          city: place.city,
          state: place.state,
          country: place.country,
        })),
        domainTypeId: selectedDomainId !== "auto" ? Number(selectedDomainId) : undefined,
        enrichMode: "async",
        fetchPlaceDetails: false,
      };

      const res = await leadService.bulkSaveDiscoveredLeads(payload);
      applyBulkSaveResponse(res);

      const summary = res.summary || {
        total: chosenPlaces.length,
        saved: 0,
        duplicates: 0,
        failed: 0,
      };
      setBulkSaveSummary(summary);

      const parts = [`Saved ${summary.saved} lead${summary.saved === 1 ? "" : "s"}`];
      if (summary.duplicates > 0) {
        parts.push(`${summary.duplicates} duplicate${summary.duplicates === 1 ? "" : "s"}`);
      }
      if (summary.failed > 0) {
        parts.push(`${summary.failed} failed`);
      }
      if (summary.saved > 0) {
        toast.success(parts.join(" · "));
      } else if (summary.duplicates > 0 && summary.failed === 0) {
        toast("All selected leads are already in your CRM (0 Save Credits used).", { icon: "ℹ️" });
      } else {
        toast.error(parts.join(" · "));
      }
    } catch (error) {
      const resData = error.response?.data || {};
      applyBulkSaveResponse(resData);
      if (resData.summary) {
        setBulkSaveSummary(resData.summary);
      }
      toast.error(
        resData.message || "Failed to save selected leads. Please try again."
      );
    } finally {
      setBulkSaving(false);
    }
  };

  const handleOpenDetails = async (place) => {
    setSelectedPlace(place);
    if (!place?.isSaved || place.savedLead || !place.placeId || loadingSavedDetails) {
      return;
    }
    try {
      setLoadingSavedDetails(true);
      const res = await leadService.getDiscoveredPlaceDetails(place.placeId, {
        refreshGoogle: false,
      });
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
            1 Search Credit runs a business search (up to 20 results). 1 Save Credit saves a unique lead and unlocks full details.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to="/admin/credits" className="btn-secondary">
            Credit Wallet
          </Link>
          <Link to="/admin/leads" className="btn-secondary">
            View My Leads
          </Link>
        </div>
      </div>

      {/* Dual Credit Wallet Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Search Credits */}
        <section className="data-card border-l-4 border-l-[#2563EB] p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                Search Credits
              </p>
              <div className="mt-1.5 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                <span>
                  <strong
                    className={`text-xl font-extrabold ${
                      isSearchExhausted ? "text-red-600 dark:text-red-400" : "text-[#0B1528] dark:text-white"
                    }`}
                  >
                    {walletLoading ? "..." : searchCredits.available}
                  </strong>{" "}
                  Available
                </span>
                <span>Used: {walletLoading ? "..." : searchCredits.consumed}</span>
                <span>Allocated: {walletLoading ? "..." : searchCredits.allocated}</span>
              </div>
            </div>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB] dark:bg-blue-500/15 dark:text-blue-400">
              <Search size={17} />
            </div>
          </div>

          {isSearchExhausted && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
              <span className="inline-flex items-center gap-1.5">
                <AlertTriangle size={14} /> Search Credits exhausted.
              </span>
              <Link to="/admin/subscription" className="font-bold underline">
                Upgrade to Pro
              </Link>
            </div>
          )}
          {!isSearchExhausted && searchCredits.isLow && (
            <p className="mt-2 text-xs font-medium text-amber-600 dark:text-amber-400">
              Low Search Credits ({searchCredits.available} left).{" "}
              <Link to="/admin/subscription" className="underline">
                Upgrade plan
              </Link>
            </p>
          )}
        </section>

        {/* Save Credits */}
        <section className="data-card border-l-4 border-l-emerald-500 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                Save Credits
              </p>
              <div className="mt-1.5 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                <span>
                  <strong
                    className={`text-xl font-extrabold ${
                      isSaveExhausted ? "text-red-600 dark:text-red-400" : "text-[#0B1528] dark:text-white"
                    }`}
                  >
                    {walletLoading ? "..." : saveCredits.available}
                  </strong>{" "}
                  Available
                </span>
                <span>Used: {walletLoading ? "..." : saveCredits.consumed}</span>
                <span>Allocated: {walletLoading ? "..." : saveCredits.allocated}</span>
              </div>
            </div>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
              <BookmarkCheck size={17} />
            </div>
          </div>

          {isSaveExhausted && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
              <span className="inline-flex items-center gap-1.5">
                <AlertTriangle size={14} /> Save Credits exhausted.
              </span>
              <Link to="/admin/subscription" className="font-bold underline">
                Upgrade to Pro
              </Link>
            </div>
          )}
          {!isSaveExhausted && saveCredits.isLow && (
            <p className="mt-2 text-xs font-medium text-amber-600 dark:text-amber-400">
              Low Save Credits ({saveCredits.available} left).{" "}
              <Link to="/admin/subscription" className="underline">
                Upgrade plan
              </Link>
            </p>
          )}
        </section>
      </div>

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
            {/* <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Business Name / Keyword
              </label>
              <input
                value={filters.businessName}
                onChange={(e) => setFilters((f) => ({ ...f, businessName: e.target.value }))}
                placeholder="e.g. Dental Clinic, Café"
                className="field w-full"
              />
            </div> */}
            <div>
              <label className="mb-1 block text-s font-semibold text-slate-600 dark:text-slate-400">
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
            {/* <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                Location / Area
              </label>
              <input
                value={filters.location}
                onChange={(e) => setFilters((f) => ({ ...f, location: e.target.value }))}
                placeholder="e.g. Bandra West, Downtown"
                className="field w-full"
              />
            </div> */}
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
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="submit"
              disabled={searching || isSearchExhausted}
              className="btn-primary !bg-[#2563EB] hover:!bg-[#1d4ed8]"
            >
              {searching ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
              {searching ? "Searching..." : "Search Businesses (1 Search Credit)"}
            </button>
            <button type="button" onClick={clearFilters} className="btn-secondary">
              <RotateCcw size={15} />
              Reset
            </button>
            {isSearchExhausted && (
              <Link
                to="/admin/subscription"
                className="btn-primary !bg-[#0B1528] hover:!bg-slate-800"
              >
                <Sparkles size={14} />
                Upgrade for Search Credits
              </Link>
            )}
          </div>
          <span className="text-xs text-slate-400">
            1 Search Credit per search · Previewing details & page refresh use 0 credits.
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
              Try broadening your location, category, or keywords.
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

            {selectablePlaces.length > 0 && (
              <div className="data-card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={allSelectableSelected}
                      disabled={bulkSaving}
                      onChange={handleToggleSelectAllUnsaved}
                      className="h-4 w-4 rounded border-slate-300 accent-[#2563EB]"
                    />
                    Select All Unsaved ({selectablePlaces.length})
                  </label>

                  {selectedPlaceCount > 0 && (
                    <>
                      <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-[#2563EB] dark:bg-blue-500/15 dark:text-blue-300">
                        {selectedPlaceCount} selected
                      </span>
                      <button
                        type="button"
                        onClick={handleClearSelection}
                        disabled={bulkSaving}
                        className="text-xs font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                      >
                        Clear
                      </button>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleBulkSave}
                  disabled={bulkSaving || selectedPlaceCount === 0 || isSaveExhausted}
                  className="btn-primary !min-h-[2.15rem] !bg-[#2563EB] !px-4 !py-1.5 text-xs hover:!bg-[#1d4ed8] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {bulkSaving ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      Saving {selectedPlaceCount} Lead{selectedPlaceCount === 1 ? "" : "s"}...
                    </>
                  ) : (
                    <>
                      <BookmarkCheck size={14} />
                      Save Selected ({selectedPlaceCount})
                    </>
                  )}
                </button>
              </div>
            )}

            {bulkSaveSummary && (
              <div className="data-card flex flex-wrap items-center justify-between gap-3 border border-blue-200 bg-blue-50/60 px-4 py-2.5 text-xs dark:border-blue-900/50 dark:bg-blue-950/20">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-semibold text-[#0B1528] dark:text-white">
                    Bulk Save Result:
                  </span>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-semibold text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                    Saved: {bulkSaveSummary.saved}
                  </span>
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                    Duplicates: {bulkSaveSummary.duplicates}
                  </span>
                  <span className="rounded-full bg-red-100 px-2.5 py-0.5 font-semibold text-red-800 dark:bg-red-900/40 dark:text-red-300">
                    Failed: {bulkSaveSummary.failed}
                  </span>
                </div>
                <Link
                  to="/admin/leads"
                  className="font-semibold text-[#2563EB] hover:underline"
                >
                  View Saved Leads →
                </Link>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {results.map((place, index) => {
                const pid = place.placeId || `${place.name}-${index}`;
                const isSaving = Boolean(savingPlaceIds[pid]) || (bulkSaving && selectedPlaceIds.includes(place.placeId));
                const isSaved = Boolean(place.isSaved);
                const isSelected = Boolean(place.placeId && selectedPlaceIds.includes(place.placeId));
                const saveDisabled = isSaved || isSaving || isSaveExhausted;
                const savedLead = place.savedLead || null;
                const savedLive = savedLead?.liveGoogleData || null;
                const unlockedMapsUrl = isSaved
                  ? savedLead?.googleMapsUrl || savedLive?.googleMapsUrl || place.googleMapsUrl
                  : null;
                const locationText =
                  place.locationLabel || [place.city, place.state].filter(Boolean).join(", ");

                return (
                  <article
                    key={pid}
                    className={`data-card flex flex-col justify-between p-5 transition hover:border-blue-300 dark:hover:border-blue-800 ${
                      isSelected ? "border-[#2563EB] ring-1 ring-[#2563EB]/30" : ""
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-2.5">
                          {!isSaved && place.placeId && (
                            <input
                              type="checkbox"
                              checked={isSelected}
                              disabled={bulkSaving}
                              onChange={() => toggleSelectPlace(place.placeId)}
                              aria-label={`Select ${place.name || "business"}`}
                              className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 accent-[#2563EB]"
                            />
                          )}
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
                            <div className="flex flex-wrap items-center gap-2">
                              {place.leadScore != null && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                                  Lead Score: {place.leadScore}
                                </span>
                              )}
                              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-[#2563EB] dark:bg-blue-500/10 dark:text-blue-300">
                                Status: {place.leadStatus || "discovered"}
                              </span>
                            </div>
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
                                Phone:{" "}
                                <strong className={place.hasPhone ? "text-emerald-600 dark:text-emerald-400" : "text-slate-500"}>
                                  {place.hasPhone ? "Available" : "Not Available"}
                                </strong>
                              </span>
                            </p>
                            <p className="flex items-center gap-2">
                              <Mail size={14} className="shrink-0 text-slate-400" />
                              <span>
                                Email:{" "}
                                <strong className={place.hasEmail ? "text-emerald-600 dark:text-emerald-400" : "text-slate-500"}>
                                  {place.hasEmail ? "Available" : "Save & Enrich to discover"}
                                </strong>
                              </span>
                            </p>
                          </>
                        ) : savedLead ? (
                          <>
                            {(() => {
                              const contactPhone = getContactPhoneInfo({
                                phone: savedLead.phone || savedLive?.phone,
                                whatsappNumber: savedLead.whatsappNumber,
                              });
                              if (!contactPhone.value) return null;
                              return contactPhone.isWhatsAppFallback ? (
                                <p
                                  className="flex min-w-0 items-center gap-2 text-emerald-700 dark:text-emerald-400"
                                  title={`WhatsApp: ${contactPhone.value}`}
                                >
                                  <Phone size={14} className="shrink-0 text-emerald-600 dark:text-emerald-400" />
                                  <span className="inline-block shrink-0 rounded bg-emerald-50 px-1 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                                    WA
                                  </span>
                                  <span className="truncate">{contactPhone.value}</span>
                                </p>
                              ) : (
                                <p className="flex min-w-0 items-center gap-2">
                                  <Phone size={14} className="shrink-0 text-slate-400" />
                                  <span className="truncate">{contactPhone.value}</span>
                                </p>
                              );
                            })()}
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
                            {unlockedMapsUrl && (
                              <p className="flex min-w-0 items-center gap-2">
                                <ExternalLink size={14} className="shrink-0 text-slate-400" />
                                <a
                                  href={unlockedMapsUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="truncate text-[#2563EB] hover:underline"
                                >
                                  {unlockedMapsUrl}
                                </a>
                              </p>
                            )}
                            {savedLead.email ? (
                              <p className="flex items-center gap-2">
                                <Mail size={14} className="shrink-0 text-slate-400" />
                                <span className="truncate">{savedLead.email}</span>
                              </p>
                            ) : (savedLead.hasEmail || place.hasEmail) ? (
                              <p className="flex items-center gap-2 text-emerald-700 dark:text-emerald-300">
                                <Mail size={14} className="shrink-0" />
                                <span>Email available (open details to view)</span>
                              </p>
                            ) : null}
                            {savedLead.enrichmentStatus && (
                              <p className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                                {isEnrichmentActive(savedLead.enrichmentStatus) ? (
                                  <>
                                    <Loader2 size={12} className="shrink-0 animate-spin text-[#2563EB]" />
                                    <span>Enriching website...</span>
                                  </>
                                ) : (
                                  <span>
                                    Enrichment:{" "}
                                    <strong className="capitalize text-slate-700 dark:text-slate-200">
                                      {savedLead.enrichmentStatus.replace(/_/g, " ")}
                                    </strong>
                                  </span>
                                )}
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
                        {isSaved && unlockedMapsUrl && (
                          <a
                            href={unlockedMapsUrl}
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
                  disabled={loadingMore || isSearchExhausted}
                  onClick={handleLoadMore}
                  className="btn-secondary"
                >
                  {loadingMore ? (
                    <>
                      <Loader2 size={15} className="animate-spin" />
                      Loading more...
                    </>
                  ) : (
                    "Load More Results (1 Search Credit)"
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
                  <DetailItem label="Lead Score" value={selectedPlace.leadScore != null ? String(selectedPlace.leadScore) : "Calculated on save"} />
                  <DetailItem label="Lead Status" value={selectedPlace.leadStatus || "Discovered (Preview)"} />
                  <DetailItem
                    label="Website Availability"
                    value={selectedPlace.hasWebsite ? "Available" : "Not Available"}
                  />
                  <DetailItem
                    label="Phone Availability"
                    value={selectedPlace.hasPhone ? "Available" : "Not Available"}
                  />
                  <DetailItem
                    label="Email Availability"
                    value={selectedPlace.hasEmail ? "Available" : "Discoverable via website enrichment after saving"}
                  />
                </div>

                <div className="flex items-start gap-2.5 rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-slate-700 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-slate-200">
                  <Lock size={15} className="mt-0.5 shrink-0 text-[#2563EB]" />
                  <span>
                    Save this lead to your CRM to unlock phone number, website URL, Google Maps URL, full address, Google rating, review count, email discovery, social profiles, website analysis, and Lead Score.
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
                  <DetailItem
                    label={unlocked.phone ? "Verified Business Phone" : "Google Phone (Live)"}
                    value={
                      unlocked.phone ||
                      unlockedLive?.phone ||
                      ((unlocked.hasPhone || selectedPlace.hasPhone)
                        ? "Available (open in My Leads)"
                        : null)
                    }
                    href={
                      (unlocked.phone || unlockedLive?.phone)
                        ? `tel:${String(unlocked.phone || unlockedLive?.phone || "").replace(/[^0-9+]/g, "")}`
                        : null
                    }
                  />
                  <DetailItem
                    label="Official Email"
                    value={
                      unlocked.email ||
                      ((unlocked.hasEmail || selectedPlace.hasEmail)
                        ? "Available (open in My Leads)"
                        : null)
                    }
                    href={unlocked.email ? `mailto:${unlocked.email}` : null}
                  />
                  <DetailItem
                    label="WhatsApp"
                    value={unlocked.whatsappNumber}
                    href={
                      unlocked.whatsappNumber
                        ? `https://wa.me/${unlocked.whatsappNumber.replace(/\D/g, "")}`
                        : null
                    }
                  />
                  <DetailItem label="Website" value={unlocked.website} isLink />
                  <DetailItem label="Contact Page" value={unlocked.contactPageUrl} isLink />
                  <DetailItem label="Contact Form" value={unlocked.contactFormUrl} isLink />
                  <DetailItem
                    label="City / State / Country / Pincode"
                    value={[unlocked.city, unlocked.state, unlocked.country, unlocked.pincode].filter(Boolean).join(", ") || null}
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
                  <DetailItem label="Website Status" value={unlocked.websiteStatus} />
                  <DetailItem label="HTTPS / Mobile Responsive" value={[unlocked.https ? `HTTPS: ${unlocked.https}` : null, unlocked.mobileResponsive ? `Mobile: ${unlocked.mobileResponsive}` : null].filter(Boolean).join(" · ") || null} />
                  <DetailItem label="Page Speed" value={unlocked.pageSpeed} />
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
                      isSaveExhausted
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

function DetailItem({ label, value, isLink = false, href = null }) {
  const linkTarget = href || (isLink ? value : null);
  const openExternal = Boolean(isLink || (href && /^https?:/i.test(href)));
  return (
    <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/60">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
      {value ? (
        linkTarget ? (
          <a
            href={linkTarget}
            target={openExternal ? "_blank" : undefined}
            rel={openExternal ? "noopener noreferrer" : undefined}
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

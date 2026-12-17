export const ACTIVE_ENRICHMENT_STATUSES = new Set([
  "pending",
  "enriching",
  "processing",
]);

export const TERMINAL_ENRICHMENT_STATUSES = new Set([
  "completed",
  "failed",
  "partial",
  "no_contact_found",
  "skipped",
]);

export function isEnrichmentActive(status) {
  return ACTIVE_ENRICHMENT_STATUSES.has(status);
}

export function extractPendingLeadIds(results = [], maxIds = 50) {
  if (!Array.isArray(results) || results.length === 0) return [];
  const seen = new Set();
  const ids = [];
  for (const item of results) {
    if (!item?.isSaved || !item?.savedLeadId) continue;
    if (!isEnrichmentActive(item.savedLead?.enrichmentStatus)) continue;
    const numId = Number(item.savedLeadId);
    if (!Number.isInteger(numId) || numId <= 0 || seen.has(numId)) continue;
    seen.add(numId);
    ids.push(numId);
    if (ids.length >= maxIds) break;
  }
  return ids;
}

export function applyBatchEnrichmentResultsToPlaces(prevResults, batchResults) {
  if (!Array.isArray(prevResults) || !Array.isArray(batchResults) || batchResults.length === 0) {
    return prevResults;
  }

  const byLeadId = new Map();
  for (const entry of batchResults) {
    if (entry?.leadId != null) {
      byLeadId.set(Number(entry.leadId), entry);
    }
  }
  if (byLeadId.size === 0) return prevResults;

  let changed = false;
  const next = prevResults.map((item) => {
    const lid = item?.savedLeadId != null ? Number(item.savedLeadId) : null;
    const update = lid != null ? byLeadId.get(lid) : null;
    if (!update) return item;

    changed = true;
    const prevSaved = item.savedLead || {};
    const nextHasEmail = update.hasEmail ?? item.hasEmail;
    const nextHasPhone = update.hasPhone ?? item.hasPhone;
    const nextHasWebsite = update.hasWebsite ?? item.hasWebsite;

    return {
      ...item,
      hasEmail: nextHasEmail,
      hasPhone: nextHasPhone,
      hasWebsite: nextHasWebsite,
      emailAvailable: nextHasEmail ? "Yes" : "No",
      phoneAvailable: nextHasPhone ? "Yes" : "No",
      websiteAvailable: nextHasWebsite ? "Yes" : "No",
      savedLead: {
        ...prevSaved,
        enrichmentStatus: update.enrichmentStatus ?? prevSaved.enrichmentStatus,
        enrichedAt: update.enrichmentCompletedAt ?? prevSaved.enrichedAt ?? null,
        hasEmail: update.hasEmail ?? prevSaved.hasEmail,
        hasPhone: update.hasPhone ?? prevSaved.hasPhone,
        hasWebsite: update.hasWebsite ?? prevSaved.hasWebsite,
      },
    };
  });

  return changed ? next : prevResults;
}

export function applyBatchEnrichmentResultToPlace(prevPlace, batchResults) {
  if (!prevPlace?.savedLeadId || !Array.isArray(batchResults) || batchResults.length === 0) {
    return prevPlace;
  }
  const [updated] = applyBatchEnrichmentResultsToPlaces([prevPlace], batchResults);
  return updated || prevPlace;
}

export function applyBatchEnrichmentResultToLead(prevLead, batchResults) {
  if (!prevLead?.id || !Array.isArray(batchResults) || batchResults.length === 0) {
    return prevLead;
  }
  const lid = Number(prevLead.id);
  const update = batchResults.find((entry) => Number(entry?.leadId) === lid);
  if (!update) return prevLead;

  return {
    ...prevLead,
    enrichmentStatus: update.enrichmentStatus ?? prevLead.enrichmentStatus,
    enrichedAt: update.enrichmentCompletedAt ?? prevLead.enrichedAt ?? null,
    hasEmail: update.hasEmail ?? prevLead.hasEmail,
    hasPhone: update.hasPhone ?? prevLead.hasPhone,
    hasWebsite: update.hasWebsite ?? prevLead.hasWebsite,
  };
}

/**
 * Single-loop, non-overlapping batch enrichment poller.
 * Coordinates timer scheduling, in-flight request exclusion, error resilience,
 * and clean disposal on component unmount.
 */
export function createBatchEnrichmentPoller({
  getPendingIds,
  fetchBatchStatus,
  onResults,
  intervalMs = 2500,
  maxBatchSize = 50,
  setTimeoutFn = globalThis.setTimeout.bind(globalThis),
  clearTimeoutFn = globalThis.clearTimeout.bind(globalThis),
}) {
  let timerId = null;
  let inFlight = false;
  let disposed = false;

  const clearTimer = () => {
    if (timerId !== null) {
      clearTimeoutFn(timerId);
      timerId = null;
    }
  };

  const getIds = () => {
    const raw = getPendingIds() || [];
    const seen = new Set();
    const out = [];
    for (const id of raw) {
      const n = Number(id);
      if (Number.isInteger(n) && n > 0 && !seen.has(n)) {
        seen.add(n);
        out.push(n);
        if (out.length >= maxBatchSize) break;
      }
    }
    return out;
  };

  const scheduleNext = () => {
    if (disposed || inFlight || timerId !== null) return;
    if (getIds().length === 0) return;
    timerId = setTimeoutFn(tick, intervalMs);
  };

  const tick = async () => {
    timerId = null;
    if (disposed) return;

    const ids = getIds();
    if (ids.length === 0) return;

    if (inFlight) {
      scheduleNext();
      return;
    }

    inFlight = true;
    try {
      const res = await fetchBatchStatus(ids);
      if (!disposed && Array.isArray(res?.results) && res.results.length > 0) {
        onResults(res.results);
      }
    } catch {
      // Transient network errors must not spawn duplicate polling loops or crash UI
    } finally {
      inFlight = false;
      if (!disposed) {
        scheduleNext();
      }
    }
  };

  return {
    sync() {
      if (disposed) return;
      if (getIds().length === 0) {
        clearTimer();
        return;
      }
      scheduleNext();
    },
    dispose() {
      disposed = true;
      clearTimer();
    },
    getState() {
      return {
        hasTimer: timerId !== null,
        inFlight,
        disposed,
      };
    },
  };
}

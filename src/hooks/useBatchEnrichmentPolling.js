import { useEffect, useRef } from "react";
import leadService from "../services/leadService";
import { createBatchEnrichmentPoller } from "../utils/enrichmentPolling";

/**
 * Poll batch enrichment status for active (`pending`/`enriching`) lead IDs using
 * a single non-overlapping 2.5s timer loop and clean unmount cancellation.
 */
export function useBatchEnrichmentPolling(pendingLeadIds, onResults, intervalMs = 2500) {
  const pendingIdsRef = useRef(pendingLeadIds);
  const onResultsRef = useRef(onResults);
  const pollerRef = useRef(null);

  const pendingKey = Array.isArray(pendingLeadIds) ? pendingLeadIds.join(",") : "";

  useEffect(() => {
    onResultsRef.current = onResults;
  }, [onResults]);

  useEffect(() => {
    pendingIdsRef.current = pendingLeadIds;
    pollerRef.current?.sync();
  }, [pendingKey, pendingLeadIds]);

  useEffect(() => {
    const poller = createBatchEnrichmentPoller({
      getPendingIds: () => pendingIdsRef.current,
      fetchBatchStatus: (ids) => leadService.getBatchEnrichmentStatus(ids),
      onResults: (results) => onResultsRef.current?.(results),
      intervalMs,
    });
    pollerRef.current = poller;
    poller.sync();

    return () => {
      poller.dispose();
      if (pollerRef.current === poller) {
        pollerRef.current = null;
      }
    };
  }, [intervalMs]);
}

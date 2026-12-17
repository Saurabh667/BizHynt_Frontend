import test from "node:test";
import assert from "node:assert/strict";

import {
  applyBatchEnrichmentResultToLead,
  applyBatchEnrichmentResultToPlace,
  applyBatchEnrichmentResultsToPlaces,
  createBatchEnrichmentPoller,
  createPostEnrichmentHydrator,
  extractPendingIdsFromLeads,
  extractPendingLeadIds,
  getContactPhoneInfo,
  mergeHydratedLeadsIntoPlaces,
} from "./enrichmentPolling.js";

function createFakeTimers() {
  let nextId = 1;
  const tasks = new Map();
  return {
    setTimeoutFn(fn, delay) {
      const id = nextId++;
      tasks.set(id, { fn, delay });
      return id;
    },
    clearTimeoutFn(id) {
      tasks.delete(id);
    },
    async runNext() {
      const first = tasks.entries().next();
      if (first.done) return false;
      const [id, { fn }] = first.value;
      tasks.delete(id);
      await fn();
      return true;
    },
    pendingCount() {
      return tasks.size;
    },
  };
}

test("1. Multiple pending leads produce one batch request", async () => {
  const timers = createFakeTimers();
  let places = [
    { placeId: "p1", isSaved: true, savedLeadId: 101, savedLead: { id: 101, name: "A", enrichmentStatus: "pending" } },
    { placeId: "p2", isSaved: true, savedLeadId: 102, savedLead: { id: 102, name: "B", enrichmentStatus: "enriching" } },
    { placeId: "p3", isSaved: true, savedLeadId: 103, savedLead: { id: 103, name: "C", enrichmentStatus: "pending" } },
    { placeId: "p4", isSaved: true, savedLeadId: 104, savedLead: { id: 104, name: "D", enrichmentStatus: "completed" } },
  ];

  const requests = [];
  const poller = createBatchEnrichmentPoller({
    getPendingIds: () => extractPendingLeadIds(places),
    fetchBatchStatus: async (ids) => {
      requests.push(ids);
      return {
        success: true,
        results: ids.map((id) => ({
          leadId: id,
          enrichmentStatus: "pending",
          enrichmentCompletedAt: null,
          hasEmail: false,
          hasPhone: false,
          hasWebsite: true,
        })),
      };
    },
    onResults: (batch) => {
      places = applyBatchEnrichmentResultsToPlaces(places, batch);
    },
    setTimeoutFn: timers.setTimeoutFn,
    clearTimeoutFn: timers.clearTimeoutFn,
  });

  poller.sync();
  assert.equal(timers.pendingCount(), 1);
  await timers.runNext();

  assert.equal(requests.length, 1);
  assert.deepEqual(requests[0], [101, 102, 103]);
  poller.dispose();
});

test("2 & 3 & 4. Completed and failed leads stop polling while pending leads continue", async () => {
  const timers = createFakeTimers();
  let places = [
    { placeId: "p1", isSaved: true, savedLeadId: 101, savedLead: { id: 101, enrichmentStatus: "pending" } },
    { placeId: "p2", isSaved: true, savedLeadId: 102, savedLead: { id: 102, enrichmentStatus: "enriching" } },
    { placeId: "p3", isSaved: true, savedLeadId: 103, savedLead: { id: 103, enrichmentStatus: "pending" } },
  ];

  const requests = [];
  let tickNum = 0;
  const poller = createBatchEnrichmentPoller({
    getPendingIds: () => extractPendingLeadIds(places),
    fetchBatchStatus: async (ids) => {
      tickNum += 1;
      requests.push(ids);
      if (tickNum === 1) {
        return {
          success: true,
          results: [
            { leadId: 101, enrichmentStatus: "completed", enrichmentCompletedAt: "2026-12-17T10:30:00Z", hasEmail: true, hasPhone: true, hasWebsite: true },
            { leadId: 102, enrichmentStatus: "failed", enrichmentCompletedAt: null, hasEmail: false, hasPhone: false, hasWebsite: true },
            { leadId: 103, enrichmentStatus: "pending", enrichmentCompletedAt: null, hasEmail: false, hasPhone: false, hasWebsite: true },
          ],
        };
      }
      return {
        success: true,
        results: [
          { leadId: 103, enrichmentStatus: "completed", enrichmentCompletedAt: "2026-12-17T10:30:05Z", hasEmail: true, hasPhone: false, hasWebsite: true },
        ],
      };
    },
    onResults: (batch) => {
      places = applyBatchEnrichmentResultsToPlaces(places, batch);
      poller.sync();
    },
    setTimeoutFn: timers.setTimeoutFn,
    clearTimeoutFn: timers.clearTimeoutFn,
  });

  poller.sync();
  await timers.runNext(); // Tick 1: 101 completed, 102 failed, 103 still pending
  assert.deepEqual(requests[0], [101, 102, 103]);
  assert.equal(timers.pendingCount(), 1); // Only 1 timer remains for 103

  await timers.runNext(); // Tick 2: only 103 polled, now completed
  assert.deepEqual(requests[1], [103]);
  assert.equal(timers.pendingCount(), 0); // Polling stops completely
  assert.equal(await timers.runNext(), false);
  poller.dispose();
});

test("5. No overlapping requests occur while previous request is in-flight", async () => {
  const timers = createFakeTimers();
  const places = [
    { placeId: "p1", isSaved: true, savedLeadId: 201, savedLead: { id: 201, enrichmentStatus: "pending" } },
  ];

  let resolveInFlight;
  let activeCalls = 0;
  let maxConcurrent = 0;

  const poller = createBatchEnrichmentPoller({
    getPendingIds: () => extractPendingLeadIds(places),
    fetchBatchStatus: () => {
      activeCalls += 1;
      maxConcurrent = Math.max(maxConcurrent, activeCalls);
      return new Promise((resolve) => {
        resolveInFlight = () => {
          activeCalls -= 1;
          resolve({ success: true, results: [] });
        };
      });
    },
    onResults: () => {},
    setTimeoutFn: timers.setTimeoutFn,
    clearTimeoutFn: timers.clearTimeoutFn,
  });

  poller.sync();
  const firstTickPromise = timers.runNext(); // Starts request 1 (still in-flight)
  assert.equal(activeCalls, 1);
  poller.sync(); // Extra sync while in-flight must NOT trigger a second overlapping call
  assert.equal(timers.pendingCount(), 0); // scheduleNext waits until in-flight finishes

  resolveInFlight();
  await firstTickPromise;
  assert.equal(maxConcurrent, 1);
  assert.equal(timers.pendingCount(), 1);
  poller.dispose();
});

test("6. Timers are cleaned up and late responses ignored on component unmount", async () => {
  const timers = createFakeTimers();
  let places = [
    { placeId: "p1", isSaved: true, savedLeadId: 301, savedLead: { id: 301, enrichmentStatus: "pending" } },
  ];
  let resolveSlowRequest;
  let onResultsCalled = false;

  const poller = createBatchEnrichmentPoller({
    getPendingIds: () => extractPendingLeadIds(places),
    fetchBatchStatus: () =>
      new Promise((resolve) => {
        resolveSlowRequest = resolve;
      }),
    onResults: () => {
      onResultsCalled = true;
    },
    setTimeoutFn: timers.setTimeoutFn,
    clearTimeoutFn: timers.clearTimeoutFn,
  });

  poller.sync();
  assert.equal(timers.pendingCount(), 1);

  // Unmount before timer fires
  poller.dispose();
  assert.equal(timers.pendingCount(), 0);
  assert.equal(poller.getState().disposed, true);

  // Also test unmount while request is in-flight
  const timers2 = createFakeTimers();
  const poller2 = createBatchEnrichmentPoller({
    getPendingIds: () => extractPendingLeadIds(places),
    fetchBatchStatus: () =>
      new Promise((resolve) => {
        resolveSlowRequest = resolve;
      }),
    onResults: () => {
      onResultsCalled = true;
    },
    setTimeoutFn: timers2.setTimeoutFn,
    clearTimeoutFn: timers2.clearTimeoutFn,
  });
  poller2.sync();
  const inflight = timers2.runNext();
  poller2.dispose();
  resolveSlowRequest({
    success: true,
    results: [{ leadId: 301, enrichmentStatus: "completed" }],
  });
  await inflight;
  assert.equal(onResultsCalled, false);
  assert.equal(timers2.pendingCount(), 0);
});

test("7. Network errors do not create multiple polling loops and recover cleanly", async () => {
  const timers = createFakeTimers();
  let places = [
    { placeId: "p1", isSaved: true, savedLeadId: 401, savedLead: { id: 401, enrichmentStatus: "pending" } },
  ];

  let attempt = 0;
  const poller = createBatchEnrichmentPoller({
    getPendingIds: () => extractPendingLeadIds(places),
    fetchBatchStatus: async (ids) => {
      attempt += 1;
      if (attempt === 1) {
        throw new Error("Network Error");
      }
      return {
        success: true,
        results: [
          {
            leadId: ids[0],
            enrichmentStatus: "completed",
            enrichmentCompletedAt: "2026-12-17T10:35:00Z",
            hasEmail: true,
            hasPhone: false,
            hasWebsite: true,
          },
        ],
      };
    },
    onResults: (batch) => {
      places = applyBatchEnrichmentResultsToPlaces(places, batch);
      poller.sync();
    },
    setTimeoutFn: timers.setTimeoutFn,
    clearTimeoutFn: timers.clearTimeoutFn,
  });

  poller.sync();
  assert.equal(timers.pendingCount(), 1);

  // Tick 1 fails with network error: exactly 1 timer remains scheduled
  await timers.runNext();
  assert.equal(attempt, 1);
  assert.equal(timers.pendingCount(), 1);

  // Sync called again does NOT add a second timer
  poller.sync();
  assert.equal(timers.pendingCount(), 1);

  // Tick 2 succeeds and stops polling
  await timers.runNext();
  assert.equal(attempt, 2);
  assert.equal(places[0].savedLead.enrichmentStatus, "completed");
  assert.equal(timers.pendingCount(), 0);
  poller.dispose();
});

test("8. Existing lead information is preserved on batch updates", () => {
  const existingPlaces = [
    {
      placeId: "ChIJ_1",
      name: "Acme Clinic",
      city: "Mumbai",
      isSaved: true,
      savedLeadId: 501,
      hasEmail: false,
      hasPhone: false,
      hasWebsite: true,
      savedLead: {
        id: 501,
        name: "Acme Clinic",
        website: "https://acme.example.com",
        googleMapsUrl: "https://maps.google.com/?cid=1",
        liveGoogleData: { googleRating: 4.8, googleReviewCount: 120 },
        enrichmentStatus: "pending",
        enrichedAt: null,
      },
    },
  ];
  const batch = [
    {
      leadId: 501,
      enrichmentStatus: "completed",
      enrichmentCompletedAt: "2026-12-17T10:40:00Z",
      hasEmail: true,
      hasPhone: true,
      hasWebsite: true,
    },
  ];

  const updatedPlaces = applyBatchEnrichmentResultsToPlaces(existingPlaces, batch);
  assert.equal(updatedPlaces[0].savedLead.name, "Acme Clinic");
  assert.equal(updatedPlaces[0].savedLead.website, "https://acme.example.com");
  assert.deepEqual(updatedPlaces[0].savedLead.liveGoogleData, { googleRating: 4.8, googleReviewCount: 120 });
  assert.equal(updatedPlaces[0].savedLead.enrichmentStatus, "completed");
  assert.equal(updatedPlaces[0].savedLead.enrichedAt, "2026-12-17T10:40:00Z");
  assert.equal(updatedPlaces[0].hasEmail, true);
  assert.equal(updatedPlaces[0].emailAvailable, "Yes");

  const updatedSelected = applyBatchEnrichmentResultToPlace(existingPlaces[0], batch);
  assert.equal(updatedSelected.savedLead.enrichmentStatus, "completed");
  assert.equal(updatedSelected.savedLead.website, "https://acme.example.com");

  const existingLead = {
    id: 501,
    name: "Acme Clinic",
    website: "https://acme.example.com",
    notes: [{ id: 1, text: "Initial note" }],
    liveGoogleData: { googleRating: 4.8 },
    enrichmentStatus: "enriching",
    enrichedAt: null,
  };
  const updatedLead = applyBatchEnrichmentResultToLead(existingLead, batch);
  assert.equal(updatedLead.name, "Acme Clinic");
  assert.deepEqual(updatedLead.notes, [{ id: 1, text: "Initial note" }]);
  assert.deepEqual(updatedLead.liveGoogleData, { googleRating: 4.8 });
  assert.equal(updatedLead.enrichmentStatus, "completed");
  assert.equal(updatedLead.enrichedAt, "2026-12-17T10:40:00Z");
  assert.equal(updatedLead.hasEmail, true);
});

test("9. Post-enrichment hydrator fetches full DB lead once on terminal transition and preserves liveGoogleData", async () => {
  let places = [
    {
      placeId: "ChIJ_H1",
      name: "Hydrate Dental",
      isSaved: true,
      savedLeadId: 801,
      savedLead: {
        id: 801,
        name: "Hydrate Dental",
        phone: "022 1000 1000",
        website: "https://hydrate.example.org",
        email: null,
        whatsappNumber: null,
        liveGoogleData: { googleRating: 4.9, googleReviewCount: 300 },
        enrichmentStatus: "enriching",
      },
    },
  ];

  const fetchedIds = [];
  const hydrator = createPostEnrichmentHydrator({
    fetchLeadDetails: async (leadId) => {
      fetchedIds.push(leadId);
      return {
        lead: {
          id: leadId,
          phone: "+91 98200 77777",
          email: "care@hydrate.example.org",
          whatsappNumber: "+91 98200 77777",
          website: "https://hydrate.example.org",
          enrichmentStatus: "completed",
          leadScore: 88,
        },
      };
    },
    onHydrated: (hydratedLeads) => {
      const byId = new Map(hydratedLeads.map((l) => [Number(l.id), l]));
      places = mergeHydratedLeadsIntoPlaces(places, byId);
    },
  });

  // Active status does NOT trigger hydration
  await hydrator.hydrateFromBatchResults([{ leadId: 801, enrichmentStatus: "enriching" }]);
  assert.deepEqual(fetchedIds, []);

  // Terminal transition hydrates full details once
  await hydrator.hydrateFromBatchResults([{ leadId: 801, enrichmentStatus: "completed" }]);
  assert.deepEqual(fetchedIds, [801]);
  assert.equal(places[0].savedLead.phone, "+91 98200 77777");
  assert.equal(places[0].savedLead.email, "care@hydrate.example.org");
  assert.equal(places[0].savedLead.whatsappNumber, "+91 98200 77777");
  assert.equal(places[0].savedLead.leadScore, 88);
  assert.deepEqual(places[0].savedLead.liveGoogleData, { googleRating: 4.9, googleReviewCount: 300 });
  assert.equal(places[0].hasEmail, true);
  assert.equal(places[0].hasPhone, true);

  // Repeated terminal batch result for same lead does NOT trigger duplicate detail API calls
  await hydrator.hydrateFromBatchResults([{ leadId: 801, enrichmentStatus: "completed" }]);
  assert.deepEqual(fetchedIds, [801]);

  // Resetting for manual re-enrichment allows hydrating the next completion once
  hydrator.resetLeadIds([801]);
  await hydrator.hydrateFromBatchResults([{ leadId: 801, enrichmentStatus: "partial" }]);
  assert.deepEqual(fetchedIds, [801, 801]);
  hydrator.dispose();
});

test("10. WhatsApp fallback displays WhatsApp number only when phone is unavailable and extracts pending lead rows", () => {
  assert.deepEqual(
    getContactPhoneInfo({ phone: "022 2222 3333", whatsappNumber: "+91 99999 88888" }),
    { value: "022 2222 3333", isWhatsAppFallback: false, whatsappExtra: "+91 99999 88888" }
  );
  assert.deepEqual(
    getContactPhoneInfo({ phone: "+91 99999 88888", whatsappNumber: "+91 99999 88888" }),
    { value: "+91 99999 88888", isWhatsAppFallback: false, whatsappExtra: null }
  );
  assert.deepEqual(
    getContactPhoneInfo({ phone: null, whatsappNumber: "+91 99999 88888" }),
    { value: "+91 99999 88888", isWhatsAppFallback: true, whatsappExtra: null }
  );
  // DiscoverLeads card pattern with savedLead + savedLive phone absent -> falls back to WA cleanly
  assert.deepEqual(
    getContactPhoneInfo({
      phone: undefined,
      whatsappNumber: "+91 88888 77777",
    }),
    { value: "+91 88888 77777", isWhatsAppFallback: true, whatsappExtra: null }
  );
  assert.deepEqual(
    getContactPhoneInfo({ phone: "", whatsappNumber: null }),
    { value: "", isWhatsAppFallback: false, whatsappExtra: null }
  );

  assert.deepEqual(
    extractPendingIdsFromLeads([
      { id: 11, enrichmentStatus: "pending" },
      { id: 12, enrichmentStatus: "completed" },
      { id: 13, enrichmentStatus: "enriching" },
    ]),
    [11, 13]
  );
});

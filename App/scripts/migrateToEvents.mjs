// scripts/migrateToEvents.mjs
/**
 * Throwmetrix Migration Engine: Legacy `users/{uid}/throws` -> Event-Scoped `events/{eventId}/...`
 *
 * This script transforms legacy user-centric throwing data into the 2027 strict event-based
 * hierarchy:
 *   events/{eventId}/
 *     ├── metadata             (ownerId, discipline, title, createdAt)
 *     ├── attempts/{attemptId} (athleteId, timestamp, mediaId, analysisId, distance, unit)
 *     ├── media/{mediaId}      (storagePath, downloadURL, uploadedBy, uploadedAt)
 *     └── analysis/{analysisId}(text, generatedAt, generatedBy)
 *   user_events/{uid}/{eventId} = true
 */

/**
 * Pure transformation function that converts raw legacy users tree into the new event-scoped tree.
 * Safe to unit-test and run in dry-run mode.
 * @param {object} legacyUsersData - Snapshot of `users/` node
 * @returns {{ events: object, user_events: object, stats: object }}
 */
export function transformLegacyDataToEvents(legacyUsersData = {}) {
  const events = {};
  const user_events = {};
  let totalMigratedThrows = 0;
  let totalEventsCreated = 0;

  if (!legacyUsersData || typeof legacyUsersData !== "object") {
    return { events, user_events, stats: { totalMigratedThrows, totalEventsCreated } };
  }

  for (const [userId, userData] of Object.entries(legacyUsersData)) {
    const userThrows = userData?.throws;
    if (!userThrows || typeof userThrows !== "object") continue;

    user_events[userId] = user_events[userId] || {};

    // Group throws by discipline folder (Discus, Shotput, Javelin, Uncategorized)
    for (const [folderName, throwsMap] of Object.entries(userThrows)) {
      if (!throwsMap || typeof throwsMap !== "object") continue;

      const throwEntries = Object.entries(throwsMap);
      if (throwEntries.length === 0) continue;

      // Create an event for this user + discipline session
      const eventId = `event_${userId.substring(0, 8)}_${folderName.toLowerCase()}_${Date.now()}`;
      totalEventsCreated++;

      const eventAttempts = {};
      const eventMedia = {};
      const eventAnalysis = {};
      let earliestTime = Date.now();

      for (const [throwId, throwItem] of throwEntries) {
        totalMigratedThrows++;
        const timestamp = throwItem.timestamp || throwItem.createdAt || Date.now();
        if (timestamp < earliestTime) earliestTime = timestamp;

        const mediaId = `media_${throwId}`;
        const analysisId = `analysis_${throwId}`;

        // Build media record
        eventMedia[mediaId] = {
          mediaId,
          downloadURL: throwItem.mediaURL || "",
          storagePath: throwItem.storagePath || `events/${eventId}/media/${mediaId}.mp4`,
          uploadedBy: userId,
          uploadedAt: timestamp,
          mimeType: throwItem.mimeType || "video/mp4",
        };

        // Build analysis record
        eventAnalysis[analysisId] = {
          analysisId,
          text: throwItem.analysis || "",
          generatedAt: timestamp,
          generatedBy: "Throwmetrix Engine",
        };

        // Build attempt record
        eventAttempts[throwId] = {
          attemptId: throwId,
          athleteId: userId,
          name: throwItem.name || "Migrated Attempt",
          discipline: folderName,
          timestamp,
          mediaId,
          analysisId,
          mediaURL: throwItem.mediaURL || "",
          storagePath: throwItem.storagePath || `events/${eventId}/media/${mediaId}.mp4`,
          analysis: throwItem.analysis || "",
          distance: throwItem.distance || null,
          unit: throwItem.unit || "m",
        };
      }

      events[eventId] = {
        metadata: {
          eventId,
          ownerId: userId,
          title: `${folderName} Historical Session`,
          discipline: folderName,
          createdAt: earliestTime,
          migratedAt: Date.now(),
        },
        attempts: eventAttempts,
        media: eventMedia,
        analysis: eventAnalysis,
      };

      user_events[userId][eventId] = true;
    }
  }

  return {
    events,
    user_events,
    stats: {
      totalMigratedThrows,
      totalEventsCreated,
    },
  };
}

// Execution block when run directly from command line
if (import.meta.url === `file://${process.argv[1]}`) {
  console.log("Throwmetrix Migration Script loaded.");
  console.log("Run with sample input or import transformLegacyDataToEvents for execution.");
}

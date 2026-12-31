// scripts/migrateToEvents.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { transformLegacyDataToEvents } from "./migrateToEvents.mjs";

test("transformLegacyDataToEvents correctly groups user throws into event hierarchy", () => {
  const legacyData = {
    user_123: {
      throws: {
        Shotput: {
          throw_1: {
            name: "Glide Attempt 1",
            mediaURL: "https://storage.googleapis.com/test/shot1.mp4",
            analysis: "Event: Shot Put\nTechnique: Solid drive\n* Keep chin up.",
            createdAt: 1700000000000,
          },
          throw_2: {
            name: "Spin Attempt 2",
            mediaURL: "https://storage.googleapis.com/test/shot2.mp4",
            analysis: "Event: Shot Put\nTechnique: Good torque\n* Block left leg.",
            createdAt: 1700000050000,
          },
        },
        Discus: {
          throw_3: {
            name: "Discus High Wind",
            mediaURL: "https://storage.googleapis.com/test/disc1.mp4",
            analysis: "Event: Discus\nTechnique: Wide sweep\n* Wait on right foot.",
            createdAt: 1700000100000,
          },
        },
      },
    },
  };

  const result = transformLegacyDataToEvents(legacyData);

  assert.equal(result.stats.totalMigratedThrows, 3);
  assert.equal(result.stats.totalEventsCreated, 2);

  const eventIds = Object.keys(result.events);
  assert.equal(eventIds.length, 2);

  // Validate user_events index
  assert.ok(result.user_events.user_123);
  for (const id of eventIds) {
    assert.equal(result.user_events.user_123[id], true);
  }

  // Validate event structure
  for (const id of eventIds) {
    const event = result.events[id];
    assert.ok(event.metadata);
    assert.equal(event.metadata.ownerId, "user_123");
    assert.ok(event.metadata.discipline);
    assert.ok(Object.keys(event.attempts).length > 0);
    assert.ok(Object.keys(event.media).length > 0);
    assert.ok(Object.keys(event.analysis).length > 0);

    for (const [attemptId, attempt] of Object.entries(event.attempts)) {
      assert.equal(attempt.athleteId, "user_123");
      assert.ok(attempt.mediaId);
      assert.ok(attempt.analysisId);
      assert.ok(event.media[attempt.mediaId]);
      assert.ok(event.analysis[attempt.analysisId]);
    }
  }
});

test("transformLegacyDataToEvents handles empty or null data safely", () => {
  const result = transformLegacyDataToEvents(null);
  assert.equal(result.stats.totalMigratedThrows, 0);
  assert.equal(result.stats.totalEventsCreated, 0);

  const resultEmpty = transformLegacyDataToEvents({});
  assert.equal(resultEmpty.stats.totalMigratedThrows, 0);
  assert.equal(resultEmpty.stats.totalEventsCreated, 0);
});

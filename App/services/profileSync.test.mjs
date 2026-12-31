// services/profileSync.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { resolveProfilePhoto } from "./profileSyncService.js";

test("resolveProfilePhoto returns photoURL from cached profile if present", () => {
  const cachedProfile = { photoURL: "https://cdn.throwmetrix.com/profiles/user123.jpg" };
  const authUser = { photoURL: "https://old.url/old.jpg" };

  const result = resolveProfilePhoto(cachedProfile, authUser);
  assert.equal(result, "https://cdn.throwmetrix.com/profiles/user123.jpg");
});

test("resolveProfilePhoto returns null if photoURL is explicitly null in cached profile (cleared photo)", () => {
  const cachedProfile = { photoURL: null };
  const authUser = { photoURL: "https://old.url/old.jpg" };

  const result = resolveProfilePhoto(cachedProfile, authUser);
  assert.equal(result, null);
});

test("resolveProfilePhoto falls back to authUser photoURL when cache is absent or has no photoURL", () => {
  const cachedProfileWithoutPhoto = { fullName: "Athlete Name" };
  const authUser = { photoURL: "https://auth.url/photo.jpg" };

  const result1 = resolveProfilePhoto(null, authUser);
  assert.equal(result1, "https://auth.url/photo.jpg");

  const result2 = resolveProfilePhoto(cachedProfileWithoutPhoto, authUser);
  assert.equal(result2, "https://auth.url/photo.jpg");
});

test("resolveProfilePhoto returns null when both cache and auth have no photoURL", () => {
  const cachedProfile = {};
  const authUser = {};

  const result1 = resolveProfilePhoto(null, null);
  assert.equal(result1, null);

  const result2 = resolveProfilePhoto(cachedProfile, authUser);
  assert.equal(result2, null);
});

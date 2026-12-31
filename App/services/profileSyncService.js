// services/profileSyncService.js

/**
 * Resolves the active athlete profile photo URL with deterministic priority:
 * 1. Explicitly configured photo from cached athlete profile data (takes precedence)
 * 2. Active Firebase Auth user photoURL
 * 3. Default fallback (null)
 *
 * @param {object|null} cachedProfile - Profile object parsed from AsyncStorage cache
 * @param {object|null} authUser - Firebase Auth user object
 * @returns {string|null} Resolved image URI or null
 */
export function resolveProfilePhoto(cachedProfile, authUser) {
  if (cachedProfile && typeof cachedProfile === "object" && "photoURL" in cachedProfile) {
    return cachedProfile.photoURL || null;
  }
  if (authUser && authUser.photoURL) {
    return authUser.photoURL;
  }
  return null;
}

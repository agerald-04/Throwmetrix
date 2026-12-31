// services/eventService.js
/**
 * Event-scoped persistence service for Throwmetrix
 * Implements strict event hierarchy: events/{eventId}/...
 * (metadata, attempts, measurements, media, analysis)
 */
import { ref, push, set, get, child } from "firebase/database";
import { ref as storageRef, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import { database, storage, auth } from "../config/firebaseConfig";

/**
 * Creates a new throwing event / practice session scoped under events/{eventId}
 * @param {string} userId - Owner UID
 * @param {object} eventData - { title, discipline, venue, notes }
 * @returns {Promise<string>} eventId
 */
export const createThrowEvent = async (userId, eventData = {}) => {
  if (!userId) throw new Error("Authenticated user required to create an event.");

  const eventsRef = ref(database, "events");
  const newEventRef = push(eventsRef);
  const eventId = newEventRef.key;
  const now = Date.now();

  const metadata = {
    eventId,
    ownerId: userId,
    title: eventData.title || `${eventData.discipline || "Throwing"} Session`,
    discipline: eventData.discipline || "Shotput",
    venue: eventData.venue || "Track & Field Facility",
    createdAt: now,
    updatedAt: now,
    notes: eventData.notes || "",
  };

  // Write event metadata
  await set(child(newEventRef, "metadata"), metadata);

  // Index under user_events/{uid}/{eventId}
  const userEventIndexRef = ref(database, `user_events/${userId}/${eventId}`);
  await set(userEventIndexRef, true);

  return eventId;
};

/**
 * Retrieves the most recent event for a given discipline, or creates a standard default one
 * @param {string} userId
 * @param {string} discipline - 'Shotput' | 'Discus' | 'Javelin'
 * @returns {Promise<string>} eventId
 */
export const getOrCreateCurrentEvent = async (userId, discipline = "Shotput") => {
  if (!userId) return null;

  try {
    const userEventsRef = ref(database, `user_events/${userId}`);
    const snapshot = await get(userEventsRef);

    if (snapshot.exists()) {
      const eventIds = Object.keys(snapshot.val());
      // Check for an active event matching this discipline
      for (const id of eventIds.reverse()) {
        const metaSnap = await get(ref(database, `events/${id}/metadata`));
        if (metaSnap.exists()) {
          const meta = metaSnap.val();
          if (meta.discipline?.toLowerCase() === discipline.toLowerCase()) {
            return id;
          }
        }
      }
    }
  } catch (err) {
    console.warn("Could not retrieve existing event, creating fresh event:", err.message);
  }

  // Create a new default event for this discipline
  return await createThrowEvent(userId, {
    title: `${discipline} Field Session`,
    discipline,
  });
};

/**
 * Uploads a video clip to the event-scoped storage path:
 * events/{eventId}/media/{fileName}
 * @param {string} eventId
 * @param {string} localUri
 * @param {string} mimeType
 * @returns {Promise<{ downloadURL: string, storagePath: string, fileName: string }>}
 */
export const uploadEventMedia = async (eventId, localUri, mimeType = "video/mp4") => {
  if (!eventId) throw new Error("Event ID required for media upload.");

  const ext = localUri.split(".").pop().split("?")[0] || "mp4";
  const fileName = `throw_${Date.now()}_${Math.random().toString(36).substring(2, 7)}.${ext}`;
  const storagePath = `events/${eventId}/media/${fileName}`;
  const sRef = storageRef(storage, storagePath);

  const response = await fetch(localUri);
  const blob = await response.blob();

  await uploadBytesResumable(sRef, blob, { contentType: mimeType });
  const downloadURL = await getDownloadURL(sRef);

  return { downloadURL, storagePath, fileName };
};

/**
 * Saves a completed throw attempt with media and analysis records into the event hierarchy
 * @param {object} params
 * @returns {Promise<{ attemptId: string, eventId: string }>}
 */
export const saveEventThrowAttempt = async ({
  eventId,
  userId,
  discipline = "Shotput",
  mediaURL = "",
  storagePath = "",
  analysisText = "",
  distance = null,
  unit = "m",
  folder = "Shotput",
}) => {
  const effectiveUserId = userId || auth.currentUser?.uid;
  if (!effectiveUserId) throw new Error("Authentication required.");

  let activeEventId = eventId;
  if (!activeEventId) {
    activeEventId = await getOrCreateCurrentEvent(effectiveUserId, discipline);
  }

  const now = Date.now();
  const eventBaseRef = ref(database, `events/${activeEventId}`);

  // 1. Create Media Record
  const mediaRef = push(child(eventBaseRef, "media"));
  const mediaId = mediaRef.key;
  await set(mediaRef, {
    mediaId,
    storagePath: storagePath || `events/${activeEventId}/media/${mediaId}.mp4`,
    downloadURL: mediaURL,
    uploadedBy: effectiveUserId,
    uploadedAt: now,
  });

  // 2. Create Analysis Record
  const analysisRef = push(child(eventBaseRef, "analysis"));
  const analysisId = analysisRef.key;
  await set(analysisRef, {
    analysisId,
    text: analysisText,
    discipline,
    generatedAt: now,
    generatedBy: "Throwmetrix Engine",
  });

  // 3. Create Attempt Record
  const attemptRef = push(child(eventBaseRef, "attempts"));
  const attemptId = attemptRef.key;
  await set(attemptRef, {
    attemptId,
    athleteId: effectiveUserId,
    timestamp: now,
    discipline,
    mediaId,
    analysisId,
    mediaURL,
    storagePath,
    analysis: analysisText,
    distance: distance || null,
    unit: unit || "m",
  });

  // 4. Dual-sync to user folder for seamless backwards-compatibility
  try {
    const legacyFolder = folder || discipline;
    const legacyRef = push(ref(database, `users/${effectiveUserId}/throws/${legacyFolder}`));
    await set(legacyRef, {
      id: attemptId,
      eventId: activeEventId,
      mediaURL,
      storagePath,
      analysis: analysisText,
      discipline,
      timestamp: now,
    });
  } catch (syncErr) {
    console.warn("Legacy path dual-sync warning:", syncErr.message);
  }

  return { attemptId, eventId: activeEventId, mediaId, analysisId };
};

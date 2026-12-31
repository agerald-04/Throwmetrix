// services/notificationService.js
import * as Notifications from "expo-notifications";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

export const NOTIFICATION_STORAGE_KEY = "@throwmetrix_notifications";

// Configure how notifications appear when the app is in the foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/**
 * Requests system notification permissions if not already granted.
 * @returns {Promise<boolean>} Whether permission was granted
 */
export const requestNotificationPermission = async () => {
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      await AsyncStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify(false));
      return false;
    }

    await AsyncStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify(true));
    return true;
  } catch (err) {
    console.warn("Notification permission error:", err.message);
    return false;
  }
};

/**
 * Checks whether user has enabled notifications in preferences and system settings.
 * @returns {Promise<boolean>}
 */
export const areNotificationsEnabled = async () => {
  try {
    const stored = await AsyncStorage.getItem(NOTIFICATION_STORAGE_KEY);
    if (stored !== null && JSON.parse(stored) === false) {
      return false;
    }

    const { status } = await Notifications.getPermissionsAsync();
    return status === "granted";
  } catch (err) {
    console.warn("Error checking notification status:", err.message);
    return false;
  }
};

/**
 * Sends an immediate local notification when a throw analysis has completed.
 * @param {string} discipline - 'Shot Put' | 'Discus' | 'Javelin' | 'Throw'
 */
export const sendAnalysisCompleteNotification = async (discipline = "Throw") => {
  try {
    const enabled = await areNotificationsEnabled();
    if (!enabled) return;

    const formattedDiscipline = discipline.toLowerCase().includes("shot")
      ? "Shot Put"
      : discipline;

    await Notifications.scheduleNotificationAsync({
      content: {
        title: "Throwmetrix Analysis Ready",
        body: `Your ${formattedDiscipline} attempt has been analyzed with actionable coaching cues.`,
        sound: true,
      },
      trigger: null, // Send immediately
    });
  } catch (err) {
    console.warn("Could not schedule analysis completion notification:", err.message);
  }
};

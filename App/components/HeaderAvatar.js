// components/HeaderAvatar.js
import React, { useState, useCallback, useEffect } from "react";
import { View, Image, StyleSheet, DeviceEventEmitter } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../config/firebaseConfig";
import { colors } from "../constants/theme";
import { resolveProfilePhoto } from "../services/profileSyncService";

/**
 * HeaderAvatar: Non-clickable profile photo icon displayed at the top left of screens.
 * Automatically synchronizes with the profile photo configured in Athlete Profile.
 */
export const HeaderAvatar = ({ size = 36, style }) => {
  const [photoUri, setPhotoUri] = useState(auth.currentUser?.photoURL || null);

  const syncPhoto = useCallback(async () => {
    let cachedData = null;
    const uid = auth.currentUser?.uid;
    if (uid) {
      try {
        const cached = await AsyncStorage.getItem(
          `@throwmetrix_athlete_profile_${uid}`
        );
        if (cached) {
          cachedData = JSON.parse(cached);
        }
      } catch (err) {
        console.warn("Avatar sync cache note:", err.message);
      }
    }

    const resolved = resolveProfilePhoto(cachedData, auth.currentUser);
    setPhotoUri(resolved);
  }, []);

  // Synchronize with active Auth session and local profile cache on screen focus
  useFocusEffect(
    useCallback(() => {
      let isMounted = true;
      syncPhoto();
      return () => {
        isMounted = false;
      };
    }, [syncPhoto])
  );

  // Synchronize on real-time event updates & Auth state changes
  useEffect(() => {
    syncPhoto();

    const subscription = DeviceEventEmitter.addListener(
      "athlete_profile_updated",
      (event) => {
        if (event && "photoURL" in event) {
          setPhotoUri(event.photoURL || null);
        } else {
          syncPhoto();
        }
      }
    );

    const unsubscribeAuth = onAuthStateChanged(auth, () => {
      syncPhoto();
    });

    return () => {
      subscription.remove();
      unsubscribeAuth();
    };
  }, [syncPhoto]);

  return (
    <View
      style={[
        styles.avatarContainer,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
        },
        style,
      ]}
      pointerEvents="none" // Non-clickable
    >
      {photoUri ? (
        <Image
          source={{ uri: photoUri }}
          style={[styles.avatarImage, { borderRadius: size / 2 }]}
          resizeMode="cover"
          onError={() => setPhotoUri(null)}
        />
      ) : (
        <Ionicons name="person" size={size * 0.52} color={colors.cyan} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  avatarContainer: {
    backgroundColor: colors.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: colors.cardBorderActive,
    overflow: "hidden",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
});

export default HeaderAvatar;

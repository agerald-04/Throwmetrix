import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Alert,
  ScrollView,
  Switch,
  TouchableOpacity,
  StatusBar,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { signOut } from "firebase/auth";

import { auth } from "../config/firebaseConfig";
import { colors, radii, spacing, typography, elevation } from "../constants/theme";
import BentoCard from "../components/BentoCard";
import FieldButton from "../components/FieldButton";
import {
  areNotificationsEnabled,
  requestNotificationPermission,
  NOTIFICATION_STORAGE_KEY,
} from "../services/notificationService";

const SettingsScreen = ({ navigation }) => {
  const [notifications, setNotifications] = useState(false);

  // Load persistent notification status on mount
  useEffect(() => {
    const loadPreferences = async () => {
      try {
        const enabled = await areNotificationsEnabled();
        setNotifications(enabled);
      } catch (err) {
        console.warn("Could not check notification status:", err.message);
      }
    };

    loadPreferences();
  }, []);

  // Isolated & persistent Notifications handler with permission request
  const handleToggleNotifications = async (value) => {
    if (value) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        Alert.alert(
          "Notifications Disabled",
          "Please enable notifications for Throwmetrix in your device system settings to receive analysis alerts."
        );
        setNotifications(false);
        return;
      }
      setNotifications(true);
    } else {
      setNotifications(false);
      try {
        await AsyncStorage.setItem(NOTIFICATION_STORAGE_KEY, JSON.stringify(false));
      } catch (err) {
        console.warn("Could not save notifications preference:", err.message);
      }
    }
  };

  const handleLogout = () => {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: async () => {
          try {
            await signOut(auth);
          } catch (error) {
            Alert.alert("Error logging out", error.message);
          }
        },
      },
    ]);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />

      {/* Screen Title */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      {/* Dedicated Athlete Profile Button at top */}
      <TouchableOpacity
        style={styles.athleteProfileButton}
        onPress={() => navigation.navigate("AthleteProfile")}
        activeOpacity={0.85}
      >
        <View style={styles.athleteProfileButtonContent}>
          <Text style={styles.athleteProfileName}>Athlete Profile</Text>
          <Ionicons name="chevron-forward" size={20} color={colors.cyan} />
        </View>
      </TouchableOpacity>

      {/* Isolated & Persistent App Preferences Bento Card */}
      <BentoCard
        title="Preferences"
        subtitle="Alert and notification settings"
        icon="options-outline"
        iconColor={colors.cyan}
      >
        {/* Notifications Toggle */}
        <View style={styles.toggleRow}>
          <View style={styles.toggleLabelGroup}>
            <Ionicons name="notifications-outline" size={20} color={colors.cyan} style={styles.toggleIcon} />
            <View>
              <Text style={styles.toggleTitle}>Notifications</Text>
              <Text style={styles.toggleSubtitle}>Analysis readiness & session reminders</Text>
            </View>
          </View>
          <Switch
            value={notifications}
            onValueChange={handleToggleNotifications}
            trackColor={{ false: colors.surfaceElevated, true: colors.primary }}
            thumbColor={colors.white}
          />
        </View>
      </BentoCard>

      {/* Session Security Bento Card */}
      <BentoCard
        title="Session Security"
        icon="shield-checkmark-outline"
        iconColor={colors.fieldWarning}
      >
        <FieldButton
          title="Sign Out"
          icon="log-out-outline"
          variant="danger"
          size="regular"
          onPress={handleLogout}
        />
      </BentoCard>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  contentContainer: {
    padding: spacing.base,
    paddingTop: 54,
    paddingBottom: spacing.xxxl,
  },
  header: {
    marginBottom: spacing.base,
  },
  headerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.heavy,
    color: colors.textPrimary,
  },
  athleteProfileButton: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderWidth: 1,
    borderColor: colors.cardBorderSubtle,
    marginBottom: spacing.base,
    ...elevation.card,
  },
  athleteProfileButtonContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  athleteProfileName: {
    color: colors.textPrimary,
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.3,
  },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.xs,
  },
  toggleLabelGroup: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  toggleIcon: {
    marginRight: spacing.md,
  },
  toggleTitle: {
    color: colors.textPrimary,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
  },
  toggleSubtitle: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: spacing.md,
  },
});

export default SettingsScreen;

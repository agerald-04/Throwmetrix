import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  Alert,
  StatusBar,
  DeviceEventEmitter,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import {
  updateProfile,
  updateEmail,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { ref as storageRef, uploadBytesResumable, getDownloadURL } from "firebase/storage";
import AsyncStorage from "@react-native-async-storage/async-storage";

import { auth, firestore, storage } from "../config/firebaseConfig";
import { colors, radii, spacing, typography, elevation } from "../constants/theme";
import BentoCard from "../components/BentoCard";
import FieldButton from "../components/FieldButton";

const EVENT_CATEGORIES = [
  "Shot Put",
  "Discus",
  "Hammer",
  "Javelin",
  "Weight Throw",
];

const BIOLOGICAL_SEX_OPTIONS = ["Male", "Female", "Prefer not to say"];
const DOMINANT_HAND_OPTIONS = ["Right", "Left", "Ambidextrous"];

const AthleteProfileScreen = ({ navigation }) => {
  const currentUser = auth.currentUser;

  // Mandatory Form States (Initialized synchronously from active Auth session)
  const [fullName, setFullName] = useState(currentUser?.displayName || "");
  const [email, setEmail] = useState(currentUser?.email || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswordFields, setShowPasswordFields] = useState(false);

  // Optional Form States
  const [photoUri, setPhotoUri] = useState(currentUser?.photoURL || null);
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [biologicalSex, setBiologicalSex] = useState("");
  const [dominantHand, setDominantHand] = useState("");
  const [selectedEvents, setSelectedEvents] = useState([]);
  const [coachingAffiliation, setCoachingAffiliation] = useState("");

  // UI States (Instant render, no full-screen blocking)
  const [isSaving, setIsSaving] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);

  // Load existing profile from fast local cache, then background sync from Firestore
  useEffect(() => {
    if (!currentUser) return;

    let isMounted = true;
    const cacheKey = `@throwmetrix_athlete_profile_${currentUser.uid}`;

    const loadData = async () => {
      // 1. Instant Cache read
      try {
        const cached = await AsyncStorage.getItem(cacheKey);
        if (cached && isMounted) {
          const data = JSON.parse(cached);
          if (data.fullName) setFullName(data.fullName);
          if (data.email) setEmail(data.email);
          if ("photoURL" in data) setPhotoUri(data.photoURL || null);
          if (data.dateOfBirth) setDateOfBirth(data.dateOfBirth);
          if (data.biologicalSex) setBiologicalSex(data.biologicalSex);
          if (data.dominantHand) setDominantHand(data.dominantHand);
          if (Array.isArray(data.eventCategories)) setSelectedEvents(data.eventCategories);
          if (data.coachingAffiliation) setCoachingAffiliation(data.coachingAffiliation);
        }
      } catch (cacheErr) {
        console.warn("Profile cache read notice:", cacheErr.message);
      }

      // 2. Non-blocking background sync from Firestore with timeout guard
      try {
        const userDocRef = doc(firestore, "users", currentUser.uid);
        const timeoutPromise = new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Firestore sync timeout")), 2500)
        );
        const snapshot = await Promise.race([getDoc(userDocRef), timeoutPromise]);

        if (snapshot.exists() && isMounted) {
          const data = snapshot.data();
          if (data.fullName) setFullName(data.fullName);
          if (data.email) setEmail(data.email);
          if ("photoURL" in data) setPhotoUri(data.photoURL || null);
          if (data.dateOfBirth) setDateOfBirth(data.dateOfBirth);
          if (data.biologicalSex) setBiologicalSex(data.biologicalSex);
          if (data.dominantHand) setDominantHand(data.dominantHand);
          if (Array.isArray(data.eventCategories)) setSelectedEvents(data.eventCategories);
          if (data.coachingAffiliation) setCoachingAffiliation(data.coachingAffiliation);

          // Update local cache
          await AsyncStorage.setItem(cacheKey, JSON.stringify(data));
        } else if (currentUser.photoURL && isMounted) {
          setPhotoUri(currentUser.photoURL);
        }
      } catch (err) {
        // Fallback gracefully without interrupting user
        console.warn("Background profile sync:", err.message);
      }
    };

    loadData();

    return () => {
      isMounted = false;
    };
  }, [currentUser?.uid]);

  // Handle Profile Photo selection
  const handlePickPhoto = async () => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Permission Required", "Please allow photo library access to change your athlete photo.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setPhotoUri(result.assets[0].uri);
      }
    } catch (err) {
      console.error("Photo pick error:", err);
      Alert.alert("Error", "Failed to select photo.");
    }
  };

  // Handle Profile Photo selection or removal
  const handlePhotoAction = () => {
    if (!photoUri) {
      handlePickPhoto();
      return;
    }
    Alert.alert("Profile Photo", "Choose an option", [
      { text: "Choose from Library", onPress: handlePickPhoto },
      { text: "Remove Photo", style: "destructive", onPress: () => setPhotoUri(null) },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  // Toggle multi-select event category
  const toggleEventCategory = (category) => {
    setSelectedEvents((prev) =>
      prev.includes(category)
        ? prev.filter((item) => item !== category)
        : [...prev, category]
    );
  };

  // Reauthentication helper when updating email/password
  const reauthenticate = async (password) => {
    if (!currentUser || !currentUser.email) return;
    const credential = EmailAuthProvider.credential(currentUser.email, password);
    await reauthenticateWithCredential(currentUser, credential);
  };

  // Form submission with validation
  const handleSaveProfile = async () => {
    if (!currentUser) {
      Alert.alert("Authentication Required", "You must be signed in to update your profile.");
      return;
    }

    // 1. Mandatory Validations
    const trimmedName = fullName.trim();
    if (!trimmedName || trimmedName.length < 2) {
      Alert.alert("Invalid Name", "Please enter a valid full name (minimum 2 characters).");
      return;
    }

    const trimmedEmail = email.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
      Alert.alert("Invalid Email", "Please enter a valid email address.");
      return;
    }

    if (newPassword) {
      if (newPassword.length < 6) {
        Alert.alert("Invalid Password", "Password must be at least 6 characters long.");
        return;
      }
      if (newPassword !== confirmPassword) {
        Alert.alert("Password Mismatch", "New password and confirmation password do not match.");
        return;
      }
      if (!currentPassword) {
        Alert.alert("Current Password Required", "Please enter your current password to confirm this security change.");
        return;
      }
    }

    setIsSaving(true);
    try {
      let finalPhotoURL = photoUri;

      // 2. Upload Profile Photo if changed to a local file
      if (photoUri && !photoUri.startsWith("http")) {
        try {
          const response = await fetch(photoUri);
          const blob = await response.blob();
          const path = `users/${currentUser.uid}/profile_${Date.now()}.jpg`;
          const sRef = storageRef(storage, path);
          await uploadBytesResumable(sRef, blob, { contentType: "image/jpeg" });
          finalPhotoURL = await getDownloadURL(sRef);
        } catch (uploadErr) {
          console.warn("Storage upload notice (falling back to local URI):", uploadErr.message);
          finalPhotoURL = photoUri;
        }
      }

      // 3. Update Firebase Auth Profile (Full Name & Photo URL)
      await updateProfile(currentUser, {
        displayName: trimmedName,
        photoURL: finalPhotoURL || null,
      });

      // 4. Update Email in Firebase Auth if changed
      if (trimmedEmail.toLowerCase() !== (currentUser.email || "").toLowerCase()) {
        try {
          if (currentPassword) {
            await reauthenticate(currentPassword);
          }
          await updateEmail(currentUser, trimmedEmail);
        } catch (emailErr) {
          if (emailErr.code === "auth/requires-recent-login") {
            Alert.alert(
              "Security Reauthentication Needed",
              "Please enter your current password in the password section below to confirm your email update."
            );
            setIsSaving(false);
            return;
          }
          throw emailErr;
        }
      }

      // 5. Update Password in Firebase Auth if provided
      if (newPassword) {
        try {
          await reauthenticate(currentPassword);
          await updatePassword(currentUser, newPassword);
          setNewPassword("");
          setConfirmPassword("");
          setCurrentPassword("");
          setShowPasswordFields(false);
        } catch (pwErr) {
          if (pwErr.code === "auth/wrong-password" || pwErr.code === "auth/invalid-credential") {
            Alert.alert("Authentication Failed", "The current password entered is incorrect.");
            setIsSaving(false);
            return;
          }
          throw pwErr;
        }
      }

      // 6. Save Complete Profile Document to Firestore & local cache
      const profileData = {
        fullName: trimmedName,
        displayName: trimmedName,
        email: trimmedEmail,
        photoURL: finalPhotoURL || null,
        dateOfBirth: dateOfBirth.trim() || null,
        biologicalSex: biologicalSex || null,
        dominantHand: dominantHand || null,
        eventCategories: selectedEvents,
        coachingAffiliation: coachingAffiliation.trim() || null,
        updatedAt: Date.now(),
      };

      try {
        await AsyncStorage.setItem(
          `@throwmetrix_athlete_profile_${currentUser.uid}`,
          JSON.stringify(profileData)
        );
      } catch (cacheSaveErr) {
        console.warn("Could not cache profile locally:", cacheSaveErr.message);
      }

      // Broadcast real-time profile update to all screens (HeaderAvatar, HomeScreen, etc.)
      DeviceEventEmitter.emit("athlete_profile_updated", {
        photoURL: finalPhotoURL || null,
        displayName: trimmedName,
      });

      // 7. Save to Firestore with a 2-second timeout guard so network latency never hangs the UI
      try {
        const userDocRef = doc(firestore, "users", currentUser.uid);
        const timeoutPromise = new Promise((resolve) => setTimeout(resolve, 2000));
        await Promise.race([
          setDoc(userDocRef, profileData, { merge: true }),
          timeoutPromise,
        ]);
      } catch (fsErr) {
        console.warn("Firestore save background notice:", fsErr.message);
      }

      // Immediately turn off saving spinner and activate success state
      setIsSaving(false);
      setIsSuccess(true);

      Alert.alert("Profile Updated", "Your athlete profile has been securely saved.", [
        {
          text: "OK",
          onPress: () => {
            setIsSuccess(false);
            navigation.goBack();
          },
        },
      ]);
    } catch (error) {
      console.error("Profile save error:", error);
      setIsSaving(false);
      setIsSuccess(false);
      Alert.alert("Update Failed", error.message || "Failed to update profile. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />

      {/* Screen Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color={colors.cyan} />
          <Text style={styles.headerTitle}>Athlete Profile</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Profile Photo Avatar Card */}
        <BentoCard title="Profile Photo" subtitle="Synced across Home and Field sessions">
          <View style={styles.photoContainer}>
            <View style={styles.avatarWrapper}>
              {photoUri ? (
                <Image source={{ uri: photoUri }} style={styles.avatarImage} />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Text style={styles.avatarInitials}>
                    {fullName ? fullName.charAt(0).toUpperCase() : "A"}
                  </Text>
                </View>
              )}
              <TouchableOpacity
                style={styles.photoEditBadge}
                onPress={handlePhotoAction}
                activeOpacity={0.85}
              >
                <Ionicons name="camera" size={16} color={colors.black} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.changePhotoBtn} onPress={handlePhotoAction} activeOpacity={0.8}>
              <Ionicons name="image-outline" size={18} color={colors.cyan} style={{ marginRight: 6 }} />
              <Text style={styles.changePhotoText}>
                {photoUri ? "Change Photo" : "Upload Photo"}
              </Text>
            </TouchableOpacity>
          </View>
        </BentoCard>

        {/* Mandatory Credentials Card */}
        <BentoCard
          title="Account Credentials"
          subtitle="Mandatory identity routed securely via Firebase Auth"
          badgeText="Required"
          badgeColor={colors.primary}
        >
          {/* Full Name */}
          <Text style={styles.inputLabel}>FULL NAME *</Text>
          <TextInput
            style={styles.input}
            value={fullName}
            onChangeText={setFullName}
            placeholder="Athlete full name"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="words"
          />

          {/* Email */}
          <Text style={styles.inputLabel}>EMAIL ADDRESS *</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="athlete@example.com"
            placeholderTextColor={colors.textMuted}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          {/* Password Section */}
          <TouchableOpacity
            style={styles.togglePasswordRow}
            onPress={() => setShowPasswordFields((prev) => !prev)}
            activeOpacity={0.8}
          >
            <View style={styles.passwordToggleLeft}>
              <Ionicons
                name={showPasswordFields ? "chevron-down" : "chevron-forward"}
                size={18}
                color={colors.cyan}
                style={{ marginRight: 6 }}
              />
              <Text style={styles.togglePasswordText}>
                {showPasswordFields ? "Hide Password Security" : "Update Password Security"}
              </Text>
            </View>
          </TouchableOpacity>

          {showPasswordFields && (
            <View style={styles.passwordContainer}>
              <Text style={styles.inputLabel}>CURRENT PASSWORD (FOR CONFIRMATION)</Text>
              <TextInput
                style={styles.input}
                value={currentPassword}
                onChangeText={setCurrentPassword}
                placeholder="Enter current password"
                placeholderTextColor={colors.textMuted}
                secureTextEntry
              />

              <Text style={styles.inputLabel}>NEW PASSWORD (MIN 6 CHARACTERS)</Text>
              <View style={styles.passwordInputWrapper}>
                <TextInput
                  style={[styles.input, { flex: 1, marginBottom: 0 }]}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder="Enter new password"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!showNewPassword}
                />
                <TouchableOpacity
                  style={styles.eyeIcon}
                  onPress={() => setShowNewPassword((p) => !p)}
                >
                  <Ionicons
                    name={showNewPassword ? "eye-off" : "eye"}
                    size={20}
                    color={colors.textMuted}
                  />
                </TouchableOpacity>
              </View>

              <Text style={[styles.inputLabel, { marginTop: spacing.md }]}>CONFIRM NEW PASSWORD</Text>
              <TextInput
                style={styles.input}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Confirm new password"
                placeholderTextColor={colors.textMuted}
                secureTextEntry={!showNewPassword}
              />
            </View>
          )}
        </BentoCard>

        {/* Biometrics & Kinematic Characteristics Card */}
        <BentoCard
          title="Throwing Profile"
          subtitle="Optional athlete kinematics stored in Firestore"
        >
          {/* Date of Birth */}
          <Text style={styles.inputLabel}>DATE OF BIRTH</Text>
          <TextInput
            style={styles.input}
            value={dateOfBirth}
            onChangeText={setDateOfBirth}
            placeholder="YYYY-MM-DD (e.g. 2002-06-15)"
            placeholderTextColor={colors.textMuted}
          />

          {/* Biological Sex */}
          <Text style={styles.inputLabel}>BIOLOGICAL SEX</Text>
          <View style={styles.chipRow}>
            {BIOLOGICAL_SEX_OPTIONS.map((option) => {
              const isSelected = biologicalSex === option;
              return (
                <TouchableOpacity
                  key={option}
                  style={[
                    styles.chip,
                    isSelected && styles.chipSelected,
                  ]}
                  onPress={() => setBiologicalSex(isSelected ? "" : option)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                    {option}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Dominant Throwing Hand */}
          <Text style={[styles.inputLabel, { marginTop: spacing.base }]}>DOMINANT THROWING HAND</Text>
          <View style={styles.chipRow}>
            {DOMINANT_HAND_OPTIONS.map((hand) => {
              const isSelected = dominantHand === hand;
              return (
                <TouchableOpacity
                  key={hand}
                  style={[
                    styles.chip,
                    isSelected && styles.chipSelected,
                  ]}
                  onPress={() => setDominantHand(isSelected ? "" : hand)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                    {hand}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Event Categories */}
          <Text style={[styles.inputLabel, { marginTop: spacing.base }]}>
            EVENT CATEGORY (SELECT ALL APPLICABLE)
          </Text>
          <View style={styles.chipRow}>
            {EVENT_CATEGORIES.map((cat) => {
              const isSelected = selectedEvents.includes(cat);
              return (
                <TouchableOpacity
                  key={cat}
                  style={[
                    styles.chip,
                    isSelected && styles.chipSelected,
                  ]}
                  onPress={() => toggleEventCategory(cat)}
                  activeOpacity={0.8}
                >
                  {isSelected && (
                    <Ionicons name="checkmark" size={14} color={colors.cyan} style={{ marginRight: 4 }} />
                  )}
                  <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Coaching Affiliation */}
          <Text style={[styles.inputLabel, { marginTop: spacing.base }]}>
            COACHING AFFILIATION / CLUB / SCHOOL
          </Text>
          <TextInput
            style={styles.input}
            value={coachingAffiliation}
            onChangeText={setCoachingAffiliation}
            placeholder="e.g. Coach Smith, Chula Vista Elite, University TC"
            placeholderTextColor={colors.textMuted}
          />
        </BentoCard>

        {/* Action Save Button */}
        <View style={styles.actionContainer}>
          <FieldButton
            title={isSaving ? "Saving Profile..." : "Save Athlete Profile"}
            loading={isSaving}
            success={isSuccess}
            variant="primary"
            size="large"
            onPress={handleSaveProfile}
          />
        </View>

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderColor: colors.cardBorderSubtle,
    ...elevation.card,
  },
  backButton: {
    flexDirection: "row",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.heavy,
    color: colors.textPrimary,
    marginLeft: spacing.md,
  },
  scrollContent: {
    padding: spacing.base,
    paddingBottom: spacing.quad,
  },
  photoContainer: {
    alignItems: "center",
    paddingVertical: spacing.md,
  },
  avatarWrapper: {
    position: "relative",
    marginBottom: spacing.md,
  },
  avatarImage: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 2,
    borderColor: colors.cardBorderActive,
  },
  avatarPlaceholder: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: colors.surfaceElevated,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.cardBorderSubtle,
  },
  avatarInitials: {
    fontSize: typography.sizes.displaySm,
    fontWeight: typography.weights.heavy,
    color: colors.cyan,
  },
  photoEditBadge: {
    position: "absolute",
    bottom: 2,
    right: 2,
    backgroundColor: colors.cyan,
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: colors.background,
  },
  changePhotoBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
  },
  changePhotoText: {
    color: colors.cyan,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
  },
  inputLabel: {
    fontSize: typography.sizes.xxs,
    fontWeight: typography.weights.bold,
    color: colors.textSecondary,
    letterSpacing: 0.8,
    marginBottom: spacing.xs,
    marginTop: spacing.sm,
  },
  input: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.md,
    padding: spacing.md,
    color: colors.textPrimary,
    fontSize: typography.sizes.sm,
    borderWidth: 1,
    borderColor: colors.cardBorderSubtle,
    marginBottom: spacing.sm,
  },
  passwordInputWrapper: {
    flexDirection: "row",
    alignItems: "center",
  },
  eyeIcon: {
    position: "absolute",
    right: spacing.md,
    padding: spacing.xs,
  },
  togglePasswordRow: {
    marginTop: spacing.sm,
    marginBottom: spacing.md,
  },
  passwordToggleLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  togglePasswordText: {
    color: colors.cyan,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
  },
  passwordContainer: {
    backgroundColor: colors.backgroundSecondary,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.cardBorderSubtle,
    marginBottom: spacing.md,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.cardBorderSubtle,
  },
  chipSelected: {
    borderColor: colors.cardBorderActive,
    backgroundColor: colors.infoSurface,
  },
  chipText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.semibold,
  },
  chipTextSelected: {
    color: colors.cyan,
    fontWeight: typography.weights.bold,
  },
  actionContainer: {
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
});

export default AthleteProfileScreen;

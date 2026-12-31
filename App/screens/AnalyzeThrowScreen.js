import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Alert,
  Modal,
  TextInput,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useVideoPlayer, VideoView } from "expo-video";
import * as FileSystem from "expo-file-system/legacy";
import { Ionicons } from "@expo/vector-icons";

import {
  analyzeThrowTechnique,
  isSupportedThrow,
  detectThrowDiscipline,
} from "../services/geminiService";
import { saveEventThrowAttempt, uploadEventMedia } from "../services/eventService";
import { sendAnalysisCompleteNotification } from "../services/notificationService";
import { auth } from "../config/firebaseConfig";
import { colors, radii, spacing, typography, elevation } from "../constants/theme";
import BentoCard from "../components/BentoCard";
import FieldButton from "../components/FieldButton";

const AnalysisScreen = ({ navigation, route }) => {
  const { videoUri } = route.params || {};

  const [status, setStatus] = useState("not_started");
  const [feedback, setFeedback] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [videoName, setVideoName] = useState("");
  const [selectedFolder, setSelectedFolder] = useState("Uncategorized");
  const [isSaving, setIsSaving] = useState(false);

  const player = useVideoPlayer(videoUri || "", (p) => {
    if (videoUri) {
      p.loop = true;
      p.play();
    }
  });

  const handleAnalyze = async () => {
    setStatus("in_progress");
    try {
      const base64Data = await FileSystem.readAsStringAsync(videoUri, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const result = await analyzeThrowTechnique(base64Data, "video/mp4");
      setFeedback(result);
      setStatus("completed");

      const discipline = detectThrowDiscipline(result);
      setSelectedFolder(discipline);

      // Trigger analysis complete notification if user has enabled notifications
      sendAnalysisCompleteNotification(discipline);
    } catch (error) {
      console.error(error);
      setStatus("not_started");
      Alert.alert(
        "Analysis Error",
        error.message || "Failed to analyze video. Please try again."
      );
    }
  };

  const handleSave = async () => {
    if (!videoName.trim()) {
      Alert.alert("Input Required", "Please enter a name for your throw log.");
      return;
    }

    if (!auth.currentUser) {
      Alert.alert("Authentication Required", "You must be signed in to save throws.");
      return;
    }

    setIsSaving(true);
    try {
      // 1. Upload video to event-scoped storage: events/{eventId}/media/{fileName}
      const mediaUpload = await uploadEventMedia("active_session", videoUri, "video/mp4");

      // 2. Save into event hierarchy: events/{eventId}/... (attempts, media, analysis)
      await saveEventThrowAttempt({
        userId: auth.currentUser.uid,
        discipline: selectedFolder || "Shotput",
        mediaURL: mediaUpload.downloadURL,
        storagePath: mediaUpload.storagePath,
        analysisText: feedback || "",
        folder: selectedFolder || "Shotput",
      });

      setModalVisible(false);
      Alert.alert("Success", "Throw saved to session log!", [
        {
          text: "OK",
          onPress: () => {
            player.pause();
            navigation.navigate("Home");
          },
        },
      ]);
    } catch (error) {
      console.error("Save Error:", error);
      Alert.alert("Error", "Failed to save the throw. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const isSupported = feedback ? isSupportedThrow(feedback) : true;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={24} color={colors.cyan} />
          <Text style={styles.headerTitle}>Analyze Throw</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        
        {/* Video Player Bento Card */}
        <BentoCard
          title="Video Playback"
          subtitle="Looping review clip"
          icon="videocam"
          iconColor={colors.cyan}
          badgeText="Active Clip"
          badgeColor={colors.cyan}
        >
          <View style={styles.videoWrapper}>
            <VideoView
              style={styles.video}
              player={player}
              allowsFullscreen
              contentFit="contain"
            />
          </View>
        </BentoCard>

        {/* Status Callout Banner */}
        <View style={styles.supportedBadge}>
          <Ionicons
            name="information-circle-outline"
            size={18}
            color={colors.cyan}
            style={{ marginRight: 8 }}
          />
          <Text style={styles.supportedText}>
            Specialized for Shot Put, Discus & Javelin biomechanics
          </Text>
        </View>

        {/* Action / Feedback Bento Area */}
        {status === "not_started" && (
          <BentoCard
            title="Throwmetrix Analysis"
            icon="sparkles"
            iconColor={colors.cyan}
          >
            <FieldButton
              title="Calculate"
              icon="sparkles"
              variant="primary"
              size="large"
              onPress={handleAnalyze}
            />
          </BentoCard>
        )}

        {status === "in_progress" && (
          <BentoCard
            title="Processing Throw..."
            subtitle="Evaluating posture, velocity & release angles"
            icon="sync"
            iconColor={colors.cyan}
          >
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={colors.cyan} />
              <Text style={styles.loadingText}>
                Running Throwmetrix analysis on technique and kinematics...
              </Text>
            </View>
          </BentoCard>
        )}

        {status === "completed" && feedback && (
          <BentoCard
            title={isSupported ? "Throwmetrix Analysis" : "Unsupported Video"}
            subtitle={isSupported ? "Plain-language coaching breakdown" : "Event gatekeeper notice"}
            icon={isSupported ? "analytics" : "alert-circle"}
            iconColor={isSupported ? colors.cyan : colors.fieldWarning}
            badgeText={isSupported ? "Complete" : "Action Needed"}
            badgeColor={isSupported ? colors.cyan : colors.fieldWarning}
          >
            <View style={styles.feedbackBody}>
              <Text style={styles.feedbackText}>{feedback}</Text>

              {isSupported ? (
                <FieldButton
                  title="Save to Field Session"
                  subtitle="Archive attempt & metrics to event log"
                  icon="save-outline"
                  variant="primary"
                  size="large"
                  onPress={() => setModalVisible(true)}
                  style={{ marginTop: spacing.md }}
                />
              ) : (
                <View style={styles.unsupportedActions}>
                  <FieldButton
                    title="Choose Throwing Video"
                    subtitle="Select Shot Put, Discus, or Javelin clip"
                    icon="videocam-outline"
                    variant="accent"
                    size="large"
                    onPress={() => navigation.goBack()}
                    style={{ marginBottom: spacing.sm }}
                  />
                  <FieldButton
                    title="Save to Uncategorized"
                    subtitle="Archive without throwing metrics"
                    icon="save-outline"
                    variant="secondary"
                    size="regular"
                    onPress={() => setModalVisible(true)}
                  />
                </View>
              )}
            </View>
          </BentoCard>
        )}
      </ScrollView>

      {/* Field-Mode Save Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Save Throw Log</Text>

            <Text style={styles.label}>THROW ATTEMPT NAME</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. PR Attempt, Ring Speed Drill"
              placeholderTextColor={colors.textMuted}
              value={videoName}
              onChangeText={setVideoName}
            />

            <Text style={styles.label}>DISCIPLINE</Text>
            <View style={styles.disciplineBadge}>
              <Ionicons name="folder-outline" size={18} color={colors.cyan} style={{ marginRight: 8 }} />
              <Text style={styles.disciplineText}>{selectedFolder}</Text>
            </View>

            <View style={styles.modalActions}>
              <FieldButton
                title="Cancel"
                variant="ghost"
                size="regular"
                onPress={() => setModalVisible(false)}
                disabled={isSaving}
                fullWidth={false}
                style={{ flex: 1, marginRight: spacing.sm }}
              />
              <FieldButton
                title={isSaving ? "Saving..." : "Confirm Save"}
                loading={isSaving}
                variant="primary"
                size="regular"
                onPress={handleSave}
                disabled={isSaving}
                fullWidth={false}
                style={{ flex: 1, marginLeft: spacing.sm }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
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
  content: {
    padding: spacing.base,
    paddingBottom: spacing.xxxl,
  },
  videoWrapper: {
    width: "100%",
    height: 250,
    borderRadius: radii.lg,
    backgroundColor: colors.black,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.cardBorderSubtle,
  },
  video: {
    width: "100%",
    height: "100%",
  },
  supportedBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.infoSurface,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    marginBottom: spacing.base,
  },
  supportedText: {
    color: colors.cyanMuted,
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.medium,
    flex: 1,
  },
  loadingContainer: {
    padding: spacing.xl,
    alignItems: "center",
    justifyContent: "center",
  },
  loadingText: {
    marginTop: spacing.md,
    fontSize: typography.sizes.sm,
    color: colors.textSecondary,
    textAlign: "center",
  },
  feedbackBody: {
    width: "100%",
  },
  feedbackText: {
    color: colors.textPrimary,
    fontSize: typography.sizes.sm,
    lineHeight: 22,
    marginBottom: spacing.md,
  },
  unsupportedActions: {
    width: "100%",
    marginTop: spacing.sm,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radii.xxl,
    borderTopRightRadius: radii.xxl,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    ...elevation.modal,
  },
  modalTitle: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.heavy,
    color: colors.textPrimary,
    marginBottom: spacing.base,
  },
  label: {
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
    marginBottom: spacing.md,
  },
  disciplineBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surfaceElevated,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.cardBorderActive,
    marginBottom: spacing.xl,
  },
  disciplineText: {
    color: colors.textPrimary,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
});

export default AnalysisScreen;

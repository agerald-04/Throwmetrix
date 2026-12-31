import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { VideoView, useVideoPlayer } from "expo-video";
import { Ionicons } from "@expo/vector-icons";
import { colors, radii, spacing, typography, elevation } from "../constants/theme";
import { useResponsiveLayout } from "../hooks/useResponsiveLayout";
import BentoCard from "../components/BentoCard";
import FieldButton from "../components/FieldButton";

/**
 * Parses and formats AI analysis markdown cleanly:
 * - Turns section headers into clean bold headings
 * - Turns bullet points into neat bullet rows with cyan dots
 * - Strips all raw asterisks (* and **)
 */
const FormattedAnalysis = ({ analysisText }) => {
  if (!analysisText || typeof analysisText !== "string") {
    return <Text style={styles.analysisBodyText}>No analysis available for this throw.</Text>;
  }

  const lines = analysisText.split("\n");
  const elements = [];
  let elementKey = 0;

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i].trim();
    if (!rawLine) continue;

    // Check for bullet lines (*, -, •, 1., etc.)
    const isBullet = /^([*\-•]|\d+\.)\s+/.test(rawLine);

    // Check for section headings (Event, Biomechanics, Coaching Cues, Technique, etc.)
    const isHeading =
      /^((\*{0,2})?(Event|Biomechanics|Technique|Coaching Cues|Analysis|Kinematics|Cues):?(\*{0,2}))/i.test(
        rawLine
      ) || /^(\*{2}[^*]+\*{2}:?)$/.test(rawLine);

    if (isBullet) {
      // Strip bullet marker and asterisks
      const content = rawLine.replace(/^([*\-•]|\d+\.)\s+/, "");
      const cleaned = content.replace(/\*\*/g, "").replace(/\*/g, "").trim();

      // Check for prefix label like "Right Hip: Drive forward..."
      const colonIndex = cleaned.indexOf(":");
      const hasPrefixLabel = colonIndex > 0 && colonIndex < 28;

      elements.push(
        <View key={`bullet-${elementKey++}`} style={styles.bulletRow}>
          <View style={styles.bulletDot} />
          <Text style={styles.bulletText}>
            {hasPrefixLabel ? (
              <>
                <Text style={styles.bulletPrefix}>{cleaned.slice(0, colonIndex + 1)} </Text>
                <Text style={styles.bulletBody}>{cleaned.slice(colonIndex + 1).trim()}</Text>
              </>
            ) : (
              <Text style={styles.bulletBody}>{cleaned}</Text>
            )}
          </Text>
        </View>
      );
    } else if (isHeading) {
      const cleanedHeading = rawLine.replace(/\*\*/g, "").replace(/\*/g, "").trim();
      elements.push(
        <View key={`heading-${elementKey++}`} style={styles.headingWrapper}>
          <Text style={styles.sectionHeading}>{cleanedHeading}</Text>
        </View>
      );
    } else {
      // Regular paragraph
      const cleanedParagraph = rawLine.replace(/\*\*/g, "").replace(/\*/g, "").trim();
      elements.push(
        <Text key={`para-${elementKey++}`} style={styles.analysisBodyText}>
          {cleanedParagraph}
        </Text>
      );
    }
  }

  return <View style={styles.analysisWrapper}>{elements}</View>;
};

const ThrowDetailsScreen = ({ navigation, route }) => {
  const { throwData } = route.params || {};
  const { isTablet, isDesktop, getCardWidth } = useResponsiveLayout();

  const player = useVideoPlayer(throwData?.mediaURL ?? "", (playerInstance) => {
    if (throwData?.mediaURL) {
      playerInstance.loop = true;
      playerInstance.play();
    }
  });

  if (!throwData) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={colors.background} />
        <View style={styles.emptyContainer}>
          <Ionicons name="alert-circle-outline" size={48} color={colors.textMuted} />
          <Text style={styles.errorText}>No throw data found.</Text>
          <FieldButton
            title="Go Back"
            variant="secondary"
            size="regular"
            onPress={() => navigation.goBack()}
            style={{ marginTop: spacing.md, width: 180 }}
          />
        </View>
      </SafeAreaView>
    );
  }

  // Consistent discipline formatting ('SHOT PUT', 'DISCUS', 'JAVELIN')
  const rawDiscipline = throwData.folder || throwData.discipline || "Throw";
  const formattedDiscipline = rawDiscipline.toLowerCase().includes("shot")
    ? "SHOT PUT"
    : rawDiscipline.toUpperCase();

  const dateFormatted = throwData.createdAt || throwData.timestamp
    ? new Date(throwData.createdAt || throwData.timestamp).toLocaleDateString()
    : "Recent";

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
          <Text style={styles.headerTitle}>Throw Details</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.bentoGrid, (isTablet || isDesktop) && styles.bentoGridMultiCol]}>

          {/* Video Player Bento Card (Clean, no redundant badges/subtitles, aspect ratio matched) */}
          <BentoCard
            title="Attempt Footage"
            icon="videocam"
            iconColor={colors.cyan}
            spanWidth={getCardWidth(isDesktop ? 2 : 1)}
            style={styles.card}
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

          {/* Session Details Bento Card (Flat layout, thin divider, consistent SHOT PUT label) */}
          <BentoCard
            title="Session Details"
            icon="analytics-outline"
            iconColor={colors.cyan}
            spanWidth={getCardWidth(1)}
            style={styles.card}
          >
            <View style={styles.flatRow}>
              <Text style={styles.metaLabel}>ATTEMPT TITLE</Text>
              <Text style={styles.throwTitleText}>{throwData.name || "Unnamed Throw"}</Text>
            </View>

            <View style={styles.thinDivider} />

            <View style={styles.telemetryGrid}>
              <View style={styles.telemetryCol}>
                <Text style={styles.metaLabel}>DISCIPLINE</Text>
                <Text style={[styles.metaValueText, { color: colors.cyan }]}>
                  {formattedDiscipline}
                </Text>
              </View>
              <View style={styles.statVerticalDivider} />
              <View style={styles.telemetryCol}>
                <Text style={styles.metaLabel}>DATE LOGGED</Text>
                <Text style={styles.metaValueText}>{dateFormatted}</Text>
              </View>
            </View>
          </BentoCard>

          {/* Throwmetrix Analysis Bento Card (Markdown parsed, clean headings, neat bullets, no raw asterisks) */}
          <BentoCard
            title="Throwmetrix Analysis"
            icon="sparkles"
            iconColor={colors.cyan}
            spanWidth={getCardWidth(isDesktop ? 3 : 2)}
            style={styles.card}
          >
            <FormattedAnalysis analysisText={throwData.analysis} />
          </BentoCard>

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
    paddingBottom: spacing.xxl,
  },
  bentoGrid: {
    width: "100%",
  },
  bentoGridMultiCol: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  card: {
    marginBottom: spacing.md,
  },
  videoWrapper: {
    width: "100%",
    aspectRatio: 16 / 9,
    borderRadius: radii.lg,
    backgroundColor: colors.surfaceElevated,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.cardBorderSubtle,
  },
  video: {
    width: "100%",
    height: "100%",
  },
  flatRow: {
    paddingVertical: spacing.xs,
  },
  metaLabel: {
    fontSize: typography.sizes.xxs,
    fontWeight: typography.weights.bold,
    color: colors.textSecondary,
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  throwTitleText: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  thinDivider: {
    height: 1,
    backgroundColor: colors.divider,
    marginVertical: spacing.md,
  },
  telemetryGrid: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  telemetryCol: {
    flex: 1,
  },
  statVerticalDivider: {
    width: 1,
    height: 32,
    backgroundColor: colors.divider,
    marginHorizontal: spacing.md,
  },
  metaValueText: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  analysisWrapper: {
    width: "100%",
  },
  headingWrapper: {
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  sectionHeading: {
    color: colors.cyan,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  analysisBodyText: {
    color: colors.textPrimary,
    fontSize: typography.sizes.sm,
    lineHeight: 22,
    marginBottom: spacing.sm,
  },
  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: spacing.sm,
    paddingLeft: spacing.xs,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.cyan,
    marginTop: 8,
    marginRight: spacing.md,
  },
  bulletText: {
    flex: 1,
    lineHeight: 22,
  },
  bulletPrefix: {
    color: colors.textPrimary,
    fontWeight: typography.weights.bold,
    fontSize: typography.sizes.sm,
  },
  bulletBody: {
    color: colors.textPrimary,
    fontSize: typography.sizes.sm,
    lineHeight: 22,
  },
  emptyContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xxl,
  },
  errorText: {
    color: colors.textSecondary,
    fontSize: typography.sizes.md,
    marginTop: spacing.md,
  },
});

export default ThrowDetailsScreen;

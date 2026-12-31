import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  ScrollView,
  ActivityIndicator,
  Image,
  Alert,
  StatusBar,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useVideoPlayer, VideoView } from "expo-video";
import { auth, database, storage } from "../config/firebaseConfig";
import { ref, onValue, remove } from "firebase/database";
import { ref as storageRef, deleteObject } from "firebase/storage";
import { colors, radii, spacing, typography, elevation } from "../constants/theme";
import { useResponsiveLayout } from "../hooks/useResponsiveLayout";
import BentoCard from "../components/BentoCard";
import FieldButton from "../components/FieldButton";
import HeaderAvatar from "../components/HeaderAvatar";

const VideoItem = ({ uri, style }) => {
  const player = useVideoPlayer(uri || "", (playerInstance) => {
    if (uri) {
      playerInstance.loop = true;
    }
  });

  if (!uri) return null;

  return (
    <VideoView
      player={player}
      style={style}
      contentFit="contain"
      allowsFullscreen
      allowsPictureInPicture
    />
  );
};

const FoldersScreen = () => {
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [folderData, setFolderData] = useState([]);
  const [loading, setLoading] = useState(false);
  const { isPhone, isTablet, isDesktop, getCardWidth } = useResponsiveLayout();

  const folders = [
    {
      name: "Discus",
      icon: require("../assets/disc.jpg"),
      color: colors.cyan,
      accentBg: colors.infoSurface,
      border: colors.cardBorderActive,
    },
    {
      name: "Shotput",
      icon: require("../assets/shot.jpg"),
      color: colors.fieldWarning,
      accentBg: colors.warningSurface,
      border: "rgba(251, 146, 60, 0.4)",
    },
    {
      name: "Javelin",
      icon: require("../assets/jav.jpg"),
      color: colors.success,
      accentBg: colors.successSurface,
      border: "rgba(16, 185, 129, 0.4)",
    },
  ];

  const currentFolderConfig = folders.find((f) => f.name === selectedFolder) || folders[0];

  useEffect(() => {
    if (selectedFolder && auth.currentUser) {
      setLoading(true);
      const dbRef = ref(database, `users/${auth.currentUser.uid}/throws/${selectedFolder}`);

      const unsubscribe = onValue(
        dbRef,
        (snapshot) => {
          const data = snapshot.val();
          const loadedThrows = [];
          if (data) {
            Object.keys(data).forEach((key) => {
              loadedThrows.push({ id: key, ...data[key] });
            });
          }

          loadedThrows.sort((a, b) => (b.createdAt || b.timestamp || 0) - (a.createdAt || a.timestamp || 0));
          setFolderData(loadedThrows);
          setLoading(false);
        },
        (error) => {
          if (error?.message?.includes("permission_denied") || error?.code === "PERMISSION_DENIED") {
            console.warn("Realtime Database permission notice: Ensure rules are active.");
          } else {
            console.error("Firebase read error:", error);
            Alert.alert("Error", "Failed to load discipline data.");
          }
          setFolderData([]);
          setLoading(false);
        }
      );

      return () => unsubscribe();
    }
  }, [selectedFolder]);

  const handleDelete = (item) => {
    Alert.alert(
      "Delete Throw",
      "Are you sure you want to delete this recorded attempt?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              if (!auth.currentUser) return;

              const dbRef = ref(
                database,
                `users/${auth.currentUser.uid}/throws/${selectedFolder}/${item.id}`
              );
              await remove(dbRef);

              if (item.mediaURL) {
                try {
                  const fileRef = storageRef(storage, item.mediaURL);
                  await deleteObject(fileRef);
                } catch (storageErr) {
                  console.warn("File cleanup note:", storageErr);
                }
              }
            } catch (error) {
              console.error("Delete error:", error);
              Alert.alert("Error", "Failed to delete item.");
            }
          },
        },
      ]
    );
  };

  const renderFolderBentoCard = (folder) => (
    <BentoCard
      key={folder.name}
      title={folder.name}
      badgeText="Open"
      badgeColor={folder.color}
      spanWidth={getCardWidth(1)}
      style={{ borderColor: folder.border }}
    >
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => setSelectedFolder(folder.name)}
        style={styles.folderCardBody}
      >
        <View style={[styles.folderIconContainer, { borderColor: folder.color }]}>
          {typeof folder.icon === "string" ? (
            <Ionicons name={folder.icon} size={36} color={folder.color} />
          ) : (
            <Image source={folder.icon} style={styles.folderImage} />
          )}
        </View>

        <View style={styles.openRow}>
          <Text style={[styles.openRowText, { color: folder.color }]}>View Logs & Analysis</Text>
          <Ionicons name="arrow-forward" size={14} color={folder.color} style={{ marginLeft: 4 }} />
        </View>
      </TouchableOpacity>
    </BentoCard>
  );

  const renderThrowItem = ({ item }) => (
    <BentoCard
      title={item.name || "Unnamed Throw"}
      subtitle={item.createdAt || item.timestamp ? new Date(item.createdAt || item.timestamp).toLocaleDateString() : "Recent"}
      icon="fitness-outline"
      iconColor={currentFolderConfig.color}
      headerAction={
        <TouchableOpacity
          onPress={() => handleDelete(item)}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={styles.deleteButton}
        >
          <Ionicons name="trash-outline" size={18} color={colors.danger} />
        </TouchableOpacity>
      }
    >
      {item.mediaURL && (
        <View style={styles.mediaContainer}>
          {item.mimeType && item.mimeType.startsWith("video") ? (
            <VideoItem uri={item.mediaURL} style={styles.media} />
          ) : (
            <Image source={{ uri: item.mediaURL }} style={styles.media} resizeMode="contain" />
          )}
        </View>
      )}

      {item.analysis ? (
        <View style={styles.analysisContainer}>
          <View style={styles.analysisHeaderRow}>
            <Ionicons
              name="analytics"
              size={16}
              color={currentFolderConfig.color}
              style={{ marginRight: 6 }}
            />
            <Text style={[styles.analysisHeaderTitle, { color: currentFolderConfig.color }]}>
              Throwmetrix Analysis
            </Text>
          </View>
          <Text style={styles.throwAnalysis}>{item.analysis}</Text>
        </View>
      ) : null}
    </BentoCard>
  );

  if (selectedFolder) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor={colors.background} />
        
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => setSelectedFolder(null)}
            style={styles.backButton}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-back" size={24} color={currentFolderConfig.color} />
            <Text style={styles.headerTitle}>{selectedFolder} Archive</Text>
          </TouchableOpacity>
          <View
            style={[
              styles.headerFolderBadge,
              {
                backgroundColor: currentFolderConfig.accentBg,
                borderColor: currentFolderConfig.color,
              },
            ]}
          >
            <Text style={[styles.headerFolderBadgeText, { color: currentFolderConfig.color }]}>
              {folderData.length} ATTEMPTS
            </Text>
          </View>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={currentFolderConfig.color} style={{ marginTop: 40 }} />
        ) : (
          <FlatList
            data={folderData}
            renderItem={renderThrowItem}
            keyExtractor={(item, index) => item.id || `throw-${index}`}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="folder-open-outline" size={48} color={colors.textMuted} />
                <Text style={styles.emptyTitle}>No throws recorded in {selectedFolder}</Text>
                <Text style={styles.emptySubtitle}>
                  Analyzed throws classified as {selectedFolder} will appear here.
                </Text>
              </View>
            }
          />
        )}
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />

      <View style={styles.mainHeader}>
        <View style={styles.headerTitleRow}>
          <HeaderAvatar size={40} style={{ marginRight: spacing.md }} />
          <Text style={styles.mainHeaderTitle}>Vault</Text>
        </View>
      </View>

      <View style={[styles.foldersGrid, (isTablet || isDesktop) && styles.foldersGridMultiCol]}>
        {folders.map(renderFolderBentoCard)}
      </View>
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
  mainHeader: {
    marginBottom: spacing.xl,
  },
  headerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  mainHeaderTitle: {
    fontSize: typography.sizes.xxl,
    fontWeight: typography.weights.heavy,
    color: colors.textPrimary,
  },
  foldersGrid: {
    width: "100%",
  },
  foldersGridMultiCol: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  folderCardBody: {
    alignItems: "center",
    paddingVertical: spacing.sm,
  },
  folderIconContainer: {
    width: 72,
    height: 72,
    borderRadius: radii.xl,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1.5,
    marginBottom: spacing.md,
    overflow: "hidden",
  },
  folderImage: {
    width: "100%",
    height: "100%",
  },
  openRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: spacing.xs,
  },
  openRowText: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.base,
    paddingTop: 54,
    paddingBottom: spacing.base,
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
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginLeft: spacing.md,
  },
  headerFolderBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  headerFolderBadgeText: {
    fontSize: typography.sizes.xxs,
    fontWeight: typography.weights.heavy,
  },
  listContent: {
    padding: spacing.base,
    paddingBottom: spacing.xxxl,
  },
  mediaContainer: {
    width: "100%",
    height: 220,
    borderRadius: radii.lg,
    backgroundColor: colors.black,
    overflow: "hidden",
    marginVertical: spacing.md,
    borderWidth: 1,
    borderColor: colors.cardBorderSubtle,
  },
  media: {
    width: "100%",
    height: "100%",
  },
  analysisContainer: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.cardBorderSubtle,
    marginTop: spacing.sm,
  },
  analysisHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.xs,
  },
  analysisHeaderTitle: {
    fontSize: typography.sizes.xs,
    fontWeight: typography.weights.bold,
    textTransform: "uppercase",
  },
  throwAnalysis: {
    fontSize: typography.sizes.xs,
    color: colors.textPrimary,
    lineHeight: 20,
  },
  deleteButton: {
    padding: spacing.xs,
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xxxl,
  },
  emptyTitle: {
    fontSize: typography.sizes.md,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginTop: spacing.md,
  },
  emptySubtitle: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    textAlign: "center",
    marginTop: spacing.xs,
  },
});

export default FoldersScreen;

import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  StatusBar,
  DeviceEventEmitter,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect } from '@react-navigation/native';

import { auth, database } from '../config/firebaseConfig';
import { ref, onValue } from 'firebase/database';
import { colors, typography, spacing, radii, elevation } from '../constants/theme';
import { useResponsiveLayout } from '../hooks/useResponsiveLayout';
import BentoCard from '../components/BentoCard';
import FieldButton from '../components/FieldButton';
import HeaderAvatar from '../components/HeaderAvatar';

// Discipline color mapping: Cyan is primary accent, orange/purple reserved for small event pills
const getFolderTheme = (folder) => {
  const normalized = folder?.toLowerCase() || '';
  if (normalized.includes('shot')) {
    return { primary: colors.fieldWarning, bg: colors.warningSurface, icon: 'fitness-outline' }; // Orange
  }
  if (normalized.includes('disc')) {
    return { primary: colors.cyan, bg: colors.infoSurface, icon: 'disc-outline' }; // Cyan
  }
  if (normalized.includes('jav')) {
    return { primary: '#A78BFA', bg: 'rgba(167, 139, 250, 0.12)', icon: 'trending-up-outline' }; // Purple
  }
  return { primary: colors.cyan, bg: colors.infoSurface, icon: 'folder-outline' };
};

const HomeScreen = ({ navigation }) => {
  const [recentThrows, setRecentThrows] = useState([]);
  const [disciplineCounts, setDisciplineCounts] = useState({ Shotput: 0, Discus: 0, Javelin: 0 });
  const [userName, setUserName] = useState('Thrower');
  const { isTablet, isDesktop, getCardWidth } = useResponsiveLayout();

  useFocusEffect(
    useCallback(() => {
      if (auth.currentUser) {
        setUserName(auth.currentUser.displayName || 'Thrower');
      }
    }, [])
  );

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('athlete_profile_updated', (event) => {
      if (event?.displayName) {
        setUserName(event.displayName);
      }
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!auth.currentUser) return;

    const throwsRef = ref(database, `users/${auth.currentUser.uid}/throws`);

    const unsubscribe = onValue(
      throwsRef,
      (snapshot) => {
        const data = snapshot.val();
        let allThrows = [];
        const counts = { Shotput: 0, Discus: 0, Javelin: 0 };

        if (data) {
          Object.keys(data).forEach((folderName) => {
            const folderThrows = data[folderName];
            const normalizedFolder = folderName.toLowerCase();

            Object.keys(folderThrows).forEach((throwId) => {
              const item = folderThrows[throwId];
              allThrows.push({
                id: throwId,
                folder: folderName,
                ...item,
              });

              if (normalizedFolder.includes('shot')) counts.Shotput++;
              else if (normalizedFolder.includes('disc')) counts.Discus++;
              else if (normalizedFolder.includes('jav')) counts.Javelin++;
            });
          });

          allThrows.sort((a, b) => (b.timestamp || b.createdAt || 0) - (a.timestamp || a.createdAt || 0));
          setDisciplineCounts(counts);
          setRecentThrows(allThrows.slice(0, 5));
        } else {
          setRecentThrows([]);
          setDisciplineCounts({ Shotput: 0, Discus: 0, Javelin: 0 });
        }
      },
      (error) => {
        if (!error?.message?.includes('permission_denied')) {
          console.error('Error fetching recent throws:', error);
        }
        setRecentThrows([]);
      }
    );

    return () => unsubscribe();
  }, [auth.currentUser?.uid]);

  const handleAnalyzeNewThrow = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (permissionResult.granted === false) {
        Alert.alert('Permission Required', 'Please allow access to your photos to select a video.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['videos'],
        allowsEditing: true,
        quality: 1,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        navigation.navigate('AnalyzeThrow', {
          videoUri: result.assets[0].uri,
          throwType: 'Uncategorized',
        });
      }
    } catch (error) {
      console.error('Error picking video:', error);
      Alert.alert('Error', 'An error occurred while trying to select a video.');
    }
  };

  const handleRecordVideo = async () => {
    try {
      const cameraPerm = await ImagePicker.requestCameraPermissionsAsync();
      if (!cameraPerm.granted) {
        Alert.alert('Camera Required', 'Please grant camera permission to record throwing video.');
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['videos'],
        allowsEditing: true,
        quality: 1,
      });
      if (!result.canceled && result.assets && result.assets.length > 0) {
        navigation.navigate('AnalyzeThrow', {
          videoUri: result.assets[0].uri,
          throwType: 'Uncategorized',
        });
      }
    } catch (err) {
      console.error('Error opening camera:', err);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
      <StatusBar barStyle="light-content" backgroundColor={colors.background} />

      {/* Top Bar Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <HeaderAvatar size={40} style={{ marginRight: spacing.md }} />
          <View style={styles.welcomeTextGroup}>
            <Text style={styles.welcomeText}>Welcome, {userName}</Text>
          </View>
        </View>
      </View>

      {/* Bento Grid Layout Container */}
      <View style={[styles.bentoGrid, (isTablet || isDesktop) && styles.bentoGridMultiCol]}>

        {/* Homepage Hero Photo Banner */}
        <View style={styles.heroBannerContainer}>
          <Image
            source={require('../assets/HomepagePhoto.jpeg')}
            style={styles.heroBannerImage}
            resizeMode="cover"
          />
        </View>

        {/* Capture Section */}
        <BentoCard
          title="Field Capture"
          icon="radio-outline"
          iconColor={colors.cyan}
          spanWidth={getCardWidth(isDesktop ? 2 : 1)}
          style={styles.sectionCard}
        >
          <View style={styles.fieldActionRow}>
            <FieldButton
              title="Record Throw"
              icon="camera"
              variant="accent"
              size="regular"
              onPress={handleRecordVideo}
              style={styles.primaryActionButton}
            />
            <FieldButton
              title="Select From Library"
              icon="images-outline"
              variant="secondary"
              size="regular"
              onPress={handleAnalyzeNewThrow}
              style={styles.secondaryActionButton}
              textStyle={{ color: colors.cyan }}
            />
          </View>
        </BentoCard>

        {/* Telemetry / Metrics Section */}
        <BentoCard
          title="Telemetry"
          icon="stats-chart"
          iconColor={colors.cyan}
          spanWidth={getCardWidth(1)}
          style={styles.sectionCard}
        >
          <View style={styles.statsRow}>
            <View style={styles.statColumn}>
              <Text style={styles.statLabel}>SHOT PUT</Text>
              <Text style={[styles.statValue, { color: colors.fieldWarning }]}>{disciplineCounts.Shotput}</Text>
            </View>
            <View style={styles.statVerticalDivider} />
            <View style={styles.statColumn}>
              <Text style={styles.statLabel}>DISCUS</Text>
              <Text style={[styles.statValue, { color: colors.cyan }]}>{disciplineCounts.Discus}</Text>
            </View>
            <View style={styles.statVerticalDivider} />
            <View style={styles.statColumn}>
              <Text style={styles.statLabel}>JAVELIN</Text>
              <Text style={[styles.statValue, { color: '#A78BFA' }]}>{disciplineCounts.Javelin}</Text>
            </View>
          </View>
        </BentoCard>

        {/* Recent Clips Section */}
        <BentoCard
          title="Recent Clips"
          icon="film-outline"
          iconColor={colors.cyan}
          spanWidth={getCardWidth(isDesktop ? 3 : 2)}
          style={styles.sectionCard}
        >
          {recentThrows.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="film-outline" size={32} color={colors.textMuted} />
              <Text style={styles.emptyTitle}>No throws recorded yet</Text>
              <Text style={styles.emptySubtitle}>
                Record or select a throw to generate instant coaching cues.
              </Text>
            </View>
          ) : (
            recentThrows.map((throwItem, index) => {
              const itemTheme = getFolderTheme(throwItem.folder);
              const isLast = index === recentThrows.length - 1;
              const formattedDiscipline = throwItem.folder?.toLowerCase().includes('shot')
                ? 'SHOT PUT'
                : (throwItem.folder || 'THROW').toUpperCase();

              return (
                <View key={throwItem.id || `throw-${index}`}>
                  <TouchableOpacity
                    style={styles.throwRow}
                    onPress={() => navigation.navigate('ThrowDetails', { throwData: throwItem })}
                    activeOpacity={0.7}
                  >
                    <View style={[styles.throwIconCircle, { backgroundColor: itemTheme.bg }]}>
                      <Ionicons name={itemTheme.icon} size={18} color={itemTheme.primary} />
                    </View>

                    <View style={styles.throwInfo}>
                      <Text style={styles.throwTitle} numberOfLines={1}>
                        {throwItem.name || `${formattedDiscipline} Attempt`}
                      </Text>
                      <View style={styles.throwMetaRow}>
                        <View style={[styles.folderPill, { backgroundColor: itemTheme.bg }]}>
                          <Text style={[styles.folderPillText, { color: itemTheme.primary }]}>
                            {formattedDiscipline}
                          </Text>
                        </View>
                        <Text style={styles.throwDate}>
                          {throwItem.timestamp || throwItem.createdAt
                            ? new Date(throwItem.timestamp || throwItem.createdAt).toLocaleDateString()
                            : 'Recent'}
                        </Text>
                      </View>
                    </View>

                    <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                  </TouchableOpacity>
                  {!isLast && <View style={styles.clipDivider} />}
                </View>
              );
            })
          )}
        </BentoCard>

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
    paddingBottom: spacing.xxl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingTop: 52,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderColor: colors.cardBorderSubtle,
    marginBottom: spacing.lg,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoWrapper: {
    width: 42,
    height: 42,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    borderWidth: 1,
    borderColor: colors.cardBorderSubtle,
  },
  logo: {
    width: 30,
    height: 30,
  },
  avatarImage: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
  },
  welcomeTextGroup: {
    justifyContent: 'center',
  },
  welcomeText: {
    fontSize: typography.sizes.lg,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
  },
  bentoGrid: {
    paddingHorizontal: spacing.base,
  },
  bentoGridMultiCol: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  heroBannerContainer: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: radii.xl,
    overflow: 'hidden',
    backgroundColor: colors.surfaceElevated,
    borderWidth: 1,
    borderColor: colors.cardBorderSubtle,
    marginBottom: spacing.lg,
    ...elevation.card,
  },
  heroBannerImage: {
    width: '100%',
    height: '100%',
  },
  sectionCard: {
    marginBottom: spacing.lg,
  },
  fieldActionRow: {
    width: '100%',
  },
  primaryActionButton: {
    minHeight: 48,
    paddingVertical: spacing.sm,
    backgroundColor: colors.cyan,
    marginBottom: spacing.sm,
  },
  secondaryActionButton: {
    minHeight: 48,
    paddingVertical: spacing.sm,
    borderColor: colors.cardBorderActive,
    borderWidth: 1,
    backgroundColor: colors.surfaceElevated,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingVertical: spacing.xs,
  },
  statColumn: {
    flex: 1,
    alignItems: 'center',
  },
  statVerticalDivider: {
    width: 1,
    height: 36,
    backgroundColor: colors.divider,
  },
  statLabel: {
    color: colors.textSecondary,
    fontSize: typography.sizes.xxs,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.6,
    marginBottom: 4,
  },
  statValue: {
    fontSize: typography.sizes.xl,
    fontWeight: typography.weights.heavy,
  },
  emptyCard: {
    padding: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    color: colors.textPrimary,
    marginTop: spacing.sm,
  },
  emptySubtitle: {
    fontSize: typography.sizes.xs,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.xs,
    lineHeight: 18,
  },
  throwRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  clipDivider: {
    height: 1,
    backgroundColor: colors.divider,
  },
  throwIconCircle: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  throwInfo: {
    flex: 1,
  },
  throwTitle: {
    color: colors.textPrimary,
    fontSize: typography.sizes.sm,
    fontWeight: typography.weights.bold,
    marginBottom: 4,
  },
  throwMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  folderPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.full,
    marginRight: spacing.sm,
  },
  folderPillText: {
    fontSize: typography.sizes.xxs,
    fontWeight: typography.weights.bold,
    letterSpacing: 0.4,
  },
  throwDate: {
    color: colors.textMuted,
    fontSize: typography.sizes.xs,
  },
});

export default HomeScreen;

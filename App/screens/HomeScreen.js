import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Dimensions, Alert, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect } from '@react-navigation/native';

import { auth, database } from '../config/firebaseConfig';
import { ref, onValue } from 'firebase/database';

const { width } = Dimensions.get('window');

// Discipline color mapping for eye-catching telemetry cards
const getFolderTheme = (folder) => {
  switch (folder?.toLowerCase()) {
    case 'discus':
      return { primary: '#00F2FE', bg: 'rgba(0, 242, 254, 0.12)', border: 'rgba(0, 242, 254, 0.35)', icon: 'disc-outline' };
    case 'shotput':
      return { primary: '#FB923C', bg: 'rgba(251, 146, 60, 0.12)', border: 'rgba(251, 146, 60, 0.35)', icon: 'fitness-outline' };
    case 'javelin':
      return { primary: '#2DD4BF', bg: 'rgba(45, 212, 191, 0.12)', border: 'rgba(45, 212, 191, 0.35)', icon: 'trending-up-outline' };
    default:
      return { primary: '#A78BFA', bg: 'rgba(167, 139, 250, 0.12)', border: 'rgba(167, 139, 250, 0.35)', icon: 'folder-outline' };
  }
};

const HomeScreen = ({ navigation }) => {
  const [recentThrows, setRecentThrows] = useState([]);
  const [totalThrowsCount, setTotalThrowsCount] = useState(0);
  const [userName, setUserName] = useState('Thrower');

  useFocusEffect(
    useCallback(() => {
      if (auth.currentUser) {
        setUserName(auth.currentUser.displayName || 'Thrower');
      }
    }, [])
  );

  useEffect(() => {
    if (!auth.currentUser) return;

    const throwsRef = ref(database, `users/${auth.currentUser.uid}/throws`);

    const unsubscribe = onValue(throwsRef, (snapshot) => {
      const data = snapshot.val();
      let allThrows = [];

      if (data) {
        Object.keys(data).forEach(folderName => {
          const folderThrows = data[folderName];
          Object.keys(folderThrows).forEach(throwId => {
            allThrows.push({
              id: throwId,
              folder: folderName,
              ...folderThrows[throwId]
            });
          });
        });

        allThrows.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setTotalThrowsCount(allThrows.length);
        setRecentThrows(allThrows.slice(0, 4));
      } else {
        setRecentThrows([]);
        setTotalThrowsCount(0);
      }
    }, (error) => {
      console.error("Error fetching recent throws:", error);
    });

    return () => unsubscribe();
  }, []);

  const handleAnalyzeNewThrow = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      
      if (permissionResult.granted === false) {
        Alert.alert("Permission Required", "Please allow access to your photos to select a video.");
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
          throwType: 'Uncategorized' 
        });
      }
    } catch (error) {
      console.error("Error picking video:", error);
      Alert.alert("Error", "An error occurred while trying to select a video.");
    }
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      <StatusBar barStyle="light-content" backgroundColor="#080B11" />
      
      {/* Header Section */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerLeft}>
            <View style={styles.logoWrapper}>
              <Image
                source={require('../assets/appLogo.png')}
                style={styles.logo}
                resizeMode="contain"
              />
            </View>
            <View style={styles.welcomeTextGroup}>
              <Text style={styles.welcomeSubtitle}>BIOMECHANICAL HUB</Text>
              <Text style={styles.welcomeText}>Welcome, {userName}</Text>
            </View>
          </View>

          <View style={styles.liveStatusBadge}>
            <View style={styles.liveDot} />
            <Text style={styles.liveStatusText}>ACTIVE</Text>
          </View>
        </View>

        {/* Telemetry Metric Quick-Stats Strip */}
        <View style={styles.statsStrip}>
          <View style={[styles.statBox, styles.statBoxCyan]}>
            <View style={styles.statIconRow}>
              <Ionicons name="stats-chart" size={14} color="#00F2FE" />
              <Text style={styles.statLabel}>ANALYZED</Text>
            </View>
            <Text style={[styles.statValue, { color: '#00F2FE' }]}>{totalThrowsCount}</Text>
          </View>

          <View style={[styles.statBox, styles.statBoxEmerald]}>
            <View style={styles.statIconRow}>
              <Ionicons name="sparkles" size={14} color="#10B981" />
              <Text style={styles.statLabel}>AI MODEL</Text>
            </View>
            <Text style={[styles.statValue, { color: '#10B981' }]}>v3.8</Text>
          </View>

          <View style={[styles.statBox, styles.statBoxViolet]}>
            <View style={styles.statIconRow}>
              <Ionicons name="speedometer-outline" size={14} color="#A78BFA" />
              <Text style={styles.statLabel}>STATUS</Text>
            </View>
            <Text style={[styles.statValue, { color: '#A78BFA' }]}>Ready</Text>
          </View>
        </View>
      </View>

      {/* Hero CTA - Analyze New Throw */}
      <TouchableOpacity 
        style={styles.analyzeButton} 
        onPress={handleAnalyzeNewThrow}
        activeOpacity={0.88}
      >
        <View style={styles.analyzeButtonIconWrapper}>
          <Ionicons name="videocam" size={26} color="#00F2FE" />
        </View>
        <View style={styles.analyzeButtonTextGroup}>
          <View style={styles.analyzeBadgeRow}>
            <Text style={styles.analyzeButtonText}>Analyze New Throw</Text>
            <View style={styles.scanPill}>
              <Text style={styles.scanPillText}>AI SCAN</Text>
            </View>
          </View>
          <Text style={styles.analyzeButtonSubtext}>Record or pick video for instant coaching cues</Text>
        </View>
        <View style={styles.chevronBubble}>
          <Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
        </View>
      </TouchableOpacity>

      {/* Recent Throws Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionTitleRow}>
            <View style={styles.sectionIndicator} />
            <Text style={styles.sectionTitle}>Recent Throws</Text>
          </View>
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>{recentThrows.length} OF {totalThrowsCount}</Text>
          </View>
        </View>
        
        {recentThrows.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="film-outline" size={32} color="#64748B" />
            </View>
            <Text style={styles.emptyTitle}>No throws recorded yet</Text>
            <Text style={styles.emptySubtitle}>Tap the analyze button above to upload a video for AI biomechanics analysis.</Text>
          </View>
        ) : (
          recentThrows.map(throwItem => {
            const theme = getFolderTheme(throwItem.folder);
            return (
              <View key={throwItem.id} style={[styles.throwItem, { borderLeftColor: theme.primary }]}>
                <View style={[styles.throwIconWrapper, { backgroundColor: theme.bg, borderColor: theme.border }]}>
                  <Ionicons name={theme.icon} size={22} color={theme.primary} />
                </View>

                <View style={styles.throwItemDetails}>
                  <Text style={styles.throwItemType} numberOfLines={1}>
                    {throwItem.name || 'Unnamed Throw'}
                  </Text>
                  <View style={styles.throwMetaRow}>
                    <View style={[styles.folderPill, { backgroundColor: theme.bg, borderColor: theme.border }]}>
                      <Text style={[styles.folderPillText, { color: theme.primary }]}>
                        {throwItem.folder}
                      </Text>
                    </View>
                    <Text style={styles.throwItemDate}>
                      {throwItem.createdAt ? new Date(throwItem.createdAt).toLocaleDateString() : 'Recent'}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity 
                  style={[styles.viewDetailsButton, { borderColor: theme.border }]}
                  onPress={() => navigation.navigate('ThrowDetails', { throwData: throwItem })}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.viewDetailsButtonText, { color: theme.primary }]}>Review</Text>
                  <Ionicons name="chevron-forward" size={13} color={theme.primary} style={{ marginLeft: 2 }} />
                </TouchableOpacity>
              </View>
            );
          })
        )}

        {/* Link directing users to the Folders Screen */}
        <TouchableOpacity 
          style={styles.viewFoldersLink} 
          onPress={() => navigation.navigate('Folders')}
          activeOpacity={0.7}
        >
          <View style={styles.viewFoldersInner}>
            <Ionicons name="folder-open-outline" size={18} color="#00F2FE" style={{ marginRight: 8 }} />
            <Text style={styles.viewFoldersText}>
              Browse All Disciplines in Folders
            </Text>
            <Ionicons name="arrow-forward" size={16} color="#00F2FE" style={{ marginLeft: 6 }} />
          </View>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080B11',
  },
  header: {
    paddingVertical: 20,
    paddingTop: 54, 
    paddingHorizontal: 20,
    backgroundColor: '#0F172A',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    marginBottom: 22,
    borderWidth: 1, 
    borderColor: 'rgba(56, 189, 248, 0.22)',
    shadowColor: '#00F2FE',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 8,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  logoWrapper: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: 'rgba(8, 11, 17, 0.85)',
    borderWidth: 1.5,
    borderColor: 'rgba(0, 242, 254, 0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    shadowColor: '#00F2FE',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 5,
  },
  logo: {
    width: 42,
    height: 42,
  },
  welcomeTextGroup: {
    flex: 1,
  },
  welcomeSubtitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#00F2FE',
    letterSpacing: 1.6,
    marginBottom: 2,
  },
  welcomeText: {
    fontSize: 21,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: 0.3,
  },
  liveStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
    borderRadius: 14,
    paddingVertical: 5,
    paddingHorizontal: 10,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
    marginRight: 6,
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 4,
  },
  liveStatusText: {
    color: '#10B981',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  statsStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statBox: {
    width: '31%',
    backgroundColor: 'rgba(8, 11, 17, 0.75)',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
  },
  statBoxCyan: {
    borderColor: 'rgba(0, 242, 254, 0.25)',
  },
  statBoxEmerald: {
    borderColor: 'rgba(16, 185, 129, 0.25)',
  },
  statBoxViolet: {
    borderColor: 'rgba(167, 139, 250, 0.25)',
  },
  statIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 1,
    marginLeft: 4,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  analyzeButton: {
    backgroundColor: '#0284C7',
    paddingVertical: 18,
    paddingHorizontal: 18,
    borderRadius: 18,
    marginHorizontal: 16,
    marginBottom: 26,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5, 
    borderColor: '#38BDF8',
    elevation: 8,
    shadowColor: '#00F2FE',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
  },
  analyzeButtonIconWrapper: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(8, 11, 17, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    borderWidth: 1,
    borderColor: 'rgba(0, 242, 254, 0.4)',
  },
  analyzeButtonTextGroup: {
    flex: 1,
  },
  analyzeBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  analyzeButtonText: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF', 
  },
  scanPill: {
    backgroundColor: 'rgba(0, 242, 254, 0.2)',
    borderWidth: 1,
    borderColor: '#00F2FE',
    borderRadius: 6,
    paddingVertical: 2,
    paddingHorizontal: 6,
    marginLeft: 8,
  },
  scanPillText: {
    color: '#00F2FE',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
  analyzeButtonSubtext: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.82)',
    marginTop: 3,
  },
  chevronBubble: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 6,
  },
  section: {
    marginHorizontal: 16,
    marginBottom: 35,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionIndicator: {
    width: 4,
    height: 18,
    borderRadius: 2,
    backgroundColor: '#00F2FE',
    marginRight: 8,
  },
  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: 0.3,
  },
  countBadge: {
    backgroundColor: 'rgba(0, 242, 254, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0, 242, 254, 0.25)',
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 10,
  },
  countBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#00F2FE',
    letterSpacing: 1,
  },
  emptyCard: {
    backgroundColor: '#0F172A',
    borderRadius: 18,
    padding: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.18)',
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(8, 11, 17, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.2)',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 16,
  },
  throwItem: {
    backgroundColor: '#0F172A',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#00F2FE',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    borderWidth: 1, 
    borderColor: 'rgba(56, 189, 248, 0.18)',
    borderLeftWidth: 4, // Dynamic discipline border
  },
  throwIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  throwItemDetails: {
    flex: 1,
    marginRight: 10,
  },
  throwItemType: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
    marginBottom: 6,
  },
  throwMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  folderPill: {
    borderWidth: 1,
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 6,
    marginRight: 8,
  },
  folderPillText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  throwItemDate: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  viewDetailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(8, 11, 17, 0.7)',
    borderWidth: 1,
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: 10,
  },
  viewDetailsButtonText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  viewFoldersLink: {
    marginTop: 18,
    borderRadius: 14,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    borderWidth: 1,
    borderColor: 'rgba(0, 242, 254, 0.25)',
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  viewFoldersInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewFoldersText: {
    color: '#00F2FE',
    fontSize: 14,
    fontWeight: '700',
  },
});

export default HomeScreen;

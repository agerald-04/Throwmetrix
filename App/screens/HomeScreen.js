import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Dimensions, Alert, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect } from '@react-navigation/native';

import { auth, database } from '../config/firebaseConfig';
import { ref, onValue } from 'firebase/database';

const { width } = Dimensions.get('window');

const HomeScreen = ({ navigation }) => {
  const [recentThrows, setRecentThrows] = useState([]);
  const [userName, setUserName] = useState('Thrower');

  // Fetch username when the screen comes into focus
  useFocusEffect(
    useCallback(() => {
      if (auth.currentUser) {
        setUserName(auth.currentUser.displayName || 'Thrower');
      }
    }, [])
  );

  // Fetch data when the screen loads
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

        // Sort all throws by 'createdAt' (newest first)
        allThrows.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

        // Limit to the 4 most recent throws
        const topFourThrows = allThrows.slice(0, 4);
        setRecentThrows(topFourThrows);
      } else {
        setRecentThrows([]);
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
        <View style={styles.headerLeft}>
          <View style={styles.logoWrapper}>
            <Image
              source={require('../assets/appLogo.png')}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>
          <View style={styles.welcomeTextGroup}>
            <Text style={styles.welcomeSubtitle}>THROWMETRIX DASHBOARD</Text>
            <Text style={styles.welcomeText}>Welcome, {userName}</Text>
          </View>
        </View>
      </View>

      {/* Quick Action - Analyze New Throw */}
      <TouchableOpacity 
        style={styles.analyzeButton} 
        onPress={handleAnalyzeNewThrow}
        activeOpacity={0.85}
      >
        <View style={styles.analyzeButtonIconWrapper}>
          <Ionicons name="videocam" size={24} color="#00F2FE" />
        </View>
        <View style={styles.analyzeButtonTextGroup}>
          <Text style={styles.analyzeButtonText}>Analyze New Throw</Text>
          <Text style={styles.analyzeButtonSubtext}>Record or upload video for AI breakdown</Text>
        </View>
        <Ionicons name="chevron-forward" size={22} color="#FFFFFF" />
      </TouchableOpacity>

      {/* Recent Throws Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Throws</Text>
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>{recentThrows.length} LOGGED</Text>
          </View>
        </View>
        
        {recentThrows.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="film-outline" size={42} color="#475569" style={{ marginBottom: 12 }} />
            <Text style={styles.emptyTitle}>No throws recorded yet</Text>
            <Text style={styles.emptySubtitle}>Tap "Analyze New Throw" above to start analyzing your technique.</Text>
          </View>
        ) : (
          recentThrows.map(throwItem => (
            <View key={throwItem.id} style={styles.throwItem}>
              <View style={styles.throwIconWrapper}>
                <Ionicons name="analytics" size={22} color="#00F2FE" />
              </View>

              <View style={styles.throwItemDetails}>
                <Text style={styles.throwItemType} numberOfLines={1}>
                  {throwItem.name || 'Unnamed Throw'}
                </Text>
                <View style={styles.throwMetaRow}>
                  <View style={styles.folderPill}>
                    <Text style={styles.folderPillText}>{throwItem.folder}</Text>
                  </View>
                  <Text style={styles.throwItemDate}>
                    {throwItem.createdAt ? new Date(throwItem.createdAt).toLocaleDateString() : 'Recent'}
                  </Text>
                </View>
              </View>

              <TouchableOpacity 
                style={styles.viewDetailsButton}
                onPress={() => navigation.navigate('ThrowDetails', { throwData: throwItem })}
                activeOpacity={0.8}
              >
                <Text style={styles.viewDetailsButtonText}>Details</Text>
                <Ionicons name="chevron-forward" size={14} color="#00F2FE" style={{ marginLeft: 2 }} />
              </TouchableOpacity>
            </View>
          ))
        )}

        {/* Note directing users to the Folders Screen */}
        <TouchableOpacity 
          style={styles.viewFoldersLink} 
          onPress={() => navigation.navigate('Folders')}
          activeOpacity={0.7}
        >
          <Text style={styles.viewFoldersText}>
            View all throws in Folders
          </Text>
          <Ionicons name="arrow-forward" size={16} color="#00F2FE" style={{ marginLeft: 6 }} />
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
    paddingVertical: 22,
    paddingTop: 54, 
    paddingHorizontal: 20,
    backgroundColor: '#0F172A',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    marginBottom: 24,
    borderWidth: 1, 
    borderColor: 'rgba(56, 189, 248, 0.2)',
    shadowColor: '#00F2FE',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  logoWrapper: {
    width: 54,
    height: 54,
    borderRadius: 16,
    backgroundColor: 'rgba(8, 11, 17, 0.8)',
    borderWidth: 1.5,
    borderColor: 'rgba(0, 242, 254, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    shadowColor: '#00F2FE',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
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
    fontSize: 11,
    fontWeight: '700',
    color: '#00F2FE',
    letterSpacing: 1.2,
    marginBottom: 2,
  },
  welcomeText: {
    fontSize: 22,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: 0.3,
  },
  analyzeButton: {
    backgroundColor: '#0284C7',
    paddingVertical: 18,
    paddingHorizontal: 18,
    borderRadius: 16,
    marginHorizontal: 16,
    marginBottom: 28,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1, 
    borderColor: '#38BDF8',
    elevation: 8,
    shadowColor: '#0284C7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
  },
  analyzeButtonIconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: 'rgba(8, 11, 17, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    borderWidth: 1,
    borderColor: 'rgba(0, 242, 254, 0.3)',
  },
  analyzeButtonTextGroup: {
    flex: 1,
  },
  analyzeButtonText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF', 
  },
  analyzeButtonSubtext: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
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
  sectionTitle: {
    fontSize: 20,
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
    borderRadius: 16,
    padding: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.15)',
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
  },
  throwIconWrapper: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: 'rgba(0, 242, 254, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(0, 242, 254, 0.2)',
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
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 6,
    marginRight: 8,
  },
  folderPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#38BDF8',
  },
  throwItemDate: {
    fontSize: 12,
    color: '#64748B',
  },
  viewDetailsButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(2, 132, 199, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  viewDetailsButtonText: {
    color: '#00F2FE',
    fontSize: 13,
    fontWeight: '700',
  },
  viewFoldersLink: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  viewFoldersText: {
    color: '#00F2FE',
    fontSize: 15,
    fontWeight: '700',
  },
});

export default HomeScreen;

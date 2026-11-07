import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Image, Dimensions, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect } from '@react-navigation/native';

import { auth, database } from '../config/firebaseConfig';
import { ref, onValue } from 'firebase/database';

const { width } = Dimensions.get('window');

const HomeScreen = ({ navigation }) => {
  // 1. Create state to hold the fetched throws and username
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

  // 2. Fetch data when the screen loads
  useEffect(() => {
    if (!auth.currentUser) return;

    // Reference the user's entire 'throws' node (which contains all folders)
    const throwsRef = ref(database, `users/${auth.currentUser.uid}/throws`);

    const unsubscribe = onValue(throwsRef, (snapshot) => {
      const data = snapshot.val();
      let allThrows = [];

      if (data) {
        // data is an object containing folders (Discus, Shotput, etc.)
        // We need to loop through each folder and extract the throws
        Object.keys(data).forEach(folderName => {
          const folderThrows = data[folderName];
          Object.keys(folderThrows).forEach(throwId => {
            allThrows.push({
              id: throwId,
              folder: folderName, // Keep track of which folder it came from
              ...folderThrows[throwId]
            });
          });
        });

        // 3. Sort all throws by 'createdAt' (newest first)
        allThrows.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

        // 4. Limit to the 4 most recent throws
        const topFourThrows = allThrows.slice(0, 4);
        
        setRecentThrows(topFourThrows);
      } else {
        setRecentThrows([]);
      }
    }, (error) => {
      console.error("Error fetching recent throws:", error);
    });

    // Cleanup listener on unmount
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
      <ScrollView style={styles.container}>
      {/* Header Section */}
      <View style={styles.header}>
        <Image
          source={require('../assets/logo.png')}
          style={styles.logo}
        />
        <Text style={styles.welcomeText}>Welcome, {userName}!</Text>
      </View>

      {/* Quick Action - Analyze New Throw */}
      <TouchableOpacity style={styles.analyzeButton} onPress={handleAnalyzeNewThrow}>
        <Ionicons name="camera-outline" size={30} color="#FFFFFF" style={styles.analyzeButtonIcon} />
        <Text style={styles.analyzeButtonText}>Analyze New Throw</Text>
      </TouchableOpacity>

      {/* Recent Throws Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Throws</Text>
        
        {recentThrows.length === 0 ? (
          <Text style={{ color: '#9CA3AF', textAlign: 'center', marginTop: 10 }}>
            No recent throws found.
          </Text>
        ) : (
          recentThrows.map(throwItem => (
            <View key={throwItem.id} style={styles.throwItem}>
              {/* Note: Update icon logic if you want dynamic icons based on folder */}
              <Ionicons name="videocam-outline" size={24} color="#D2691E" style={styles.throwItemIcon} />
              <View style={styles.throwItemDetails}>
                <Text style={styles.throwItemType}>{throwItem.name || 'Unnamed Throw'}</Text>
                <Text style={styles.throwItemDate}>
                  {throwItem.createdAt ? new Date(throwItem.createdAt).toLocaleDateString() : 'Unknown Date'}
                </Text>
                <Text style={styles.throwItemAnalysis}>Folder: {throwItem.folder}</Text>
              </View>
              <TouchableOpacity 
                style={styles.viewDetailsButton}
                onPress={() => navigation.navigate('ThrowDetails', { throwData: throwItem })}
              >
                <Text style={styles.viewDetailsButtonText}>View Details</Text>
              </TouchableOpacity>
            </View>
          ))
        )}

        {/* Note directing users to the Folders Screen */}
        <TouchableOpacity 
          style={{ marginTop: 20, alignItems: 'center' }} 
          onPress={() => navigation.navigate('Folders')}
        >
          <Text style={{ color: '#D87F00', fontSize: 16, textDecorationLine: 'underline' }}>
            View all throws in Folders
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#120A2C', // Deep Space Dark Blue/Purple
  },  header: {
    paddingVertical: 25,
    paddingTop: 55, 
    backgroundColor: '#201140', // Darker purple for header
    alignItems: 'center',
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
    marginBottom: 25,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingRight: 25, // Increased padding to shift avatar left
    elevation: 12,
    shadowColor: '#00FFFF', // Cyan glow
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    borderWidth: 1, 
    borderColor: 'rgba(100, 200, 255, 0.2)',
  },
  logo: {
    width: 65,
    height: 65,
    resizeMode: 'contain',
    marginRight: 15,
    borderRadius: 32.5,
    borderWidth: 2,
    borderColor: '#D87F00',
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFF3CE', // Light cream for contrast
    flex: 1,
    textShadowColor: 'rgba(255, 165, 0, 0.7)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 5,
  },
  analyzeButton: {
    backgroundColor: '#D87F00', // Vibrant Jupiter orange
    paddingVertical: 20,
    paddingHorizontal: 30,
    borderRadius: 15,
    marginHorizontal: 15,
    marginBottom: 35,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 15,
    shadowColor: '#FFA500', // Orange glow
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    borderWidth: 1, 
    borderColor: 'rgba(255, 165, 0, 0.3)',
  },
  analyzeButtonIcon: {
    marginRight: 12,
    color: '#FFF3CE',
  },
  analyzeButtonText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF3CE', 
    textShadowColor: 'rgba(0,0,0,0.4)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  section: {
    marginHorizontal: 15,
    marginBottom: 35,
  },
  sectionTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#D87F00', // Vibrant orange for titles
    marginBottom: 18,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  throwItem: {
    backgroundColor: 'rgba(40, 20, 80, 0.6)', // Dark transparent purple
    padding: 22,
    borderRadius: 18,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#00FFFF', // Subtle cyan glow
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    borderWidth: 1, 
    borderColor: 'rgba(100, 200, 255, 0.1)',
  },
  throwItemIcon: {
    marginRight: 18,
    color: '#D87F00', // Orange icon
  },
  throwItemDetails: {
    flex: 1,
  },
  throwItemType: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFF3CE',
  },
  throwItemDate: {
    fontSize: 16,
    color: '#E0E0E0',
    marginTop: 4,
  },
  throwItemAnalysis: {
    fontSize: 16,
    color: '#D87F00', // Vibrant orange
    marginTop: 6,
    fontWeight: 'bold',
  },
  viewDetailsButton: {
    backgroundColor: '#6A3C00', // Darker red-brown
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 10,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  viewDetailsButtonText: {
    color: '#FFF3CE',
    fontSize: 15,
    fontWeight: 'bold',
  },
});

export default HomeScreen;
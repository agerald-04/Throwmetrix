import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView, TextInput, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../config/firebaseConfig';
import { signOut, updateProfile } from 'firebase/auth';

const SettingItem = ({ icon, title, onPress, color = '#FFF3CE' }) => (
  <TouchableOpacity style={styles.settingItem} onPress={onPress}>
    <View style={styles.settingItemLeft}>
      <Ionicons name={icon} size={24} color={color} style={styles.icon} />
      <Text style={[styles.settingText, { color }]}>{title}</Text>
    </View>
    <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
  </TouchableOpacity>
);

const SettingsScreen = () => {
  const [name, setName] = useState(auth.currentUser?.displayName || '');
  const [isSavingName, setIsSavingName] = useState(false);

  const handleLogout = () => {
    Alert.alert(
      "Sign Out",
      "Are you sure you want to sign out?",
      [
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
          }
        }
      ]
    );
  };

  const handleSaveName = async () => {
    if (!auth.currentUser) return;
    setIsSavingName(true);
    try {
      await updateProfile(auth.currentUser, { displayName: name });
      Alert.alert("Success", "Profile name updated successfully!");
    } catch (error) {
      Alert.alert("Error", error.message);
    } finally {
      setIsSavingName(false);
    }
  };

  const userEmail = auth.currentUser?.email || 'Not logged in';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <Text style={styles.headerTitle}>Settings</Text>

      <View style={styles.section}>
        <Text style={styles.sectionHeader}>Account</Text>
        <View style={styles.card}>
          <View style={styles.accountInfo}>
            <Ionicons name="person-circle-outline" size={50} color="#D87F00" />
            <View style={styles.accountDetails}>
              <Text style={styles.emailText}>{userEmail}</Text>
            </View>
          </View>
          
          <View style={styles.divider} />
          
          <View style={styles.profileEditContainer}>
            <Text style={styles.label}>Display Name</Text>
            <View style={styles.nameInputRow}>
              <TextInput
                style={styles.nameInput}
                value={name}
                onChangeText={setName}
                placeholder="Enter your name"
                placeholderTextColor="#9CA3AF"
              />
              <TouchableOpacity style={styles.saveNameButton} onPress={handleSaveName} disabled={isSavingName}>
                {isSavingName ? <ActivityIndicator color="#FFF3CE" size="small" /> : <Text style={styles.saveNameText}>Save</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionHeader}>Support</Text>
        <View style={styles.card}>
          <SettingItem 
            icon="help-circle-outline" 
            title="Help & Support" 
            onPress={() => Alert.alert(
              'Help & Support', 
              'Email me at the.mechanalytix.standard@gmail.com if you have any questions or need help navigating through the app.\n\nYou can also email me if you want a feature added to the app and I’ll do my best to add it!'
            )} 
          />
        </View>
      </View>

      <View style={[styles.section, styles.logoutSection]}>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={24} color="#FF6B6B" />
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
      
      <Text style={styles.versionText}>App Version 1.0.0</Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#120A2C', // Deep Space Dark Blue/Purple
  },
  contentContainer: {
    padding: 20,
    paddingTop: 60, // accommodate safe area mostly
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFF3CE', // Light cream
    marginBottom: 30,
    textShadowColor: 'rgba(216, 127, 0, 0.5)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
  section: {
    marginBottom: 25,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '600',
    color: '#9CA3AF',
    textTransform: 'uppercase',
    marginBottom: 10,
    letterSpacing: 1,
  },
  card: {
    backgroundColor: '#201140', // Slightly lighter purple
    borderRadius: 15,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(100, 200, 255, 0.1)', // Subtle cyan border
  },
  accountInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
  },
  accountDetails: {
    marginLeft: 15,
  },
  emailText: {
    fontSize: 16,
    color: '#FFF3CE',
    fontWeight: '500',
  },
  profileEditContainer: {
    padding: 20,
    paddingTop: 10,
  },
  label: {
    fontSize: 14,
    color: '#9CA3AF',
    marginBottom: 8,
  },
  nameInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  nameInput: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
    color: '#FFF3CE',
    padding: 12,
    borderRadius: 10,
    fontSize: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    marginRight: 10,
  },
  saveNameButton: {
    backgroundColor: '#D87F00',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveNameText: {
    color: '#FFF3CE',
    fontWeight: 'bold',
    fontSize: 16,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  settingItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    marginRight: 15,
  },
  settingText: {
    fontSize: 16,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    marginLeft: 55, // Align with text
  },
  logoutSection: {
    marginTop: 20,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 107, 107, 0.1)',
    padding: 16,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(255, 107, 107, 0.3)',
  },
  logoutText: {
    color: '#FF6B6B',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 10,
  },
  versionText: {
    textAlign: 'center',
    color: '#6B7280',
    fontSize: 12,
    marginTop: 20,
    marginBottom: 40,
  }
});

export default SettingsScreen;

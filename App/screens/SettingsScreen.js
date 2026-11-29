import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView, TextInput, ActivityIndicator, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../config/firebaseConfig';
import { signOut, updateProfile } from 'firebase/auth';

const SettingItem = ({ icon, title, onPress, color = '#F8FAFC' }) => (
  <TouchableOpacity style={styles.settingItem} onPress={onPress} activeOpacity={0.7}>
    <View style={styles.settingItemLeft}>
      <View style={styles.settingIconWrapper}>
        <Ionicons name={icon} size={20} color="#00F2FE" />
      </View>
      <Text style={[styles.settingText, { color }]}>{title}</Text>
    </View>
    <Ionicons name="chevron-forward" size={18} color="#64748B" />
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
      await updateProfile(auth.currentUser, { displayName: name.trim() });
      Alert.alert("Success", "Profile name updated successfully!");
    } catch (error) {
      Alert.alert("Error", error.message);
    } finally {
      setIsSavingName(false);
    }
  };

  const userEmail = auth.currentUser?.email || 'Not logged in';

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer} showsVerticalScrollIndicator={false}>
      <StatusBar barStyle="light-content" backgroundColor="#080B11" />
      
      <View style={styles.header}>
        <Text style={styles.headerSubtitle}>PREFERENCES</Text>
        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionHeader}>Account Profile</Text>
        <View style={styles.card}>
          <View style={styles.accountInfo}>
            <View style={styles.avatarWrapper}>
              <Ionicons name="person" size={26} color="#00F2FE" />
            </View>
            <View style={styles.accountDetails}>
              <Text style={styles.emailLabel}>SIGNED IN AS</Text>
              <Text style={styles.emailText}>{userEmail}</Text>
            </View>
          </View>
          
          <View style={styles.divider} />
          
          <View style={styles.profileEditContainer}>
            <Text style={styles.label}>DISPLAY NAME</Text>
            <View style={styles.nameInputRow}>
              <TextInput
                style={styles.nameInput}
                value={name}
                onChangeText={setName}
                placeholder="Enter your name"
                placeholderTextColor="#64748B"
              />
              <TouchableOpacity style={styles.saveNameButton} onPress={handleSaveName} disabled={isSavingName} activeOpacity={0.8}>
                {isSavingName ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={styles.saveNameText}>Save</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionHeader}>Support & Info</Text>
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
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.8}>
          <Ionicons name="log-out-outline" size={20} color="#F87171" />
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
      
      <Text style={styles.versionText}>Throwmetrix v1.0.0</Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080B11',
  },
  contentContainer: {
    padding: 20,
    paddingTop: 60,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 26,
  },
  headerSubtitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#00F2FE',
    letterSpacing: 1.4,
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: 0.3,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    marginBottom: 10,
    letterSpacing: 1.2,
  },
  card: {
    backgroundColor: '#0F172A',
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.2)',
    elevation: 4,
    shadowColor: '#00F2FE',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  accountInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
  },
  avatarWrapper: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: 'rgba(0, 242, 254, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(0, 242, 254, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  accountDetails: {
    marginLeft: 14,
    flex: 1,
  },
  emailLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 1,
    marginBottom: 2,
  },
  emailText: {
    fontSize: 15,
    color: '#F8FAFC',
    fontWeight: '600',
  },
  profileEditContainer: {
    padding: 18,
    paddingTop: 12,
  },
  label: {
    fontSize: 11,
    color: '#94A3B8',
    marginBottom: 8,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  nameInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  nameInput: {
    flex: 1,
    backgroundColor: 'rgba(8, 11, 17, 0.85)',
    color: '#F8FAFC',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 10,
    fontSize: 15,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.22)',
    marginRight: 10,
  },
  saveNameButton: {
    backgroundColor: '#0284C7',
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#38BDF8',
  },
  saveNameText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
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
  settingIconWrapper: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: 'rgba(0, 242, 254, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 242, 254, 0.2)',
  },
  settingText: {
    fontSize: 15,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  logoutSection: {
    marginTop: 10,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.28)',
  },
  logoutText: {
    color: '#F87171',
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8,
  },
  versionText: {
    textAlign: 'center',
    color: '#475569',
    fontSize: 12,
    marginTop: 20,
    marginBottom: 20,
    fontWeight: '500',
  }
});

export default SettingsScreen;

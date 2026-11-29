import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView, TextInput, ActivityIndicator, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { auth } from '../config/firebaseConfig';
import { signOut, updateProfile } from 'firebase/auth';

const SettingItem = ({ icon, iconColor = '#00F2FE', title, subtitle, onPress, color = '#F8FAFC' }) => (
  <TouchableOpacity style={styles.settingItem} onPress={onPress} activeOpacity={0.7}>
    <View style={styles.settingItemLeft}>
      <View style={[styles.settingIconWrapper, { borderColor: `${iconColor}40`, backgroundColor: `${iconColor}15` }]}>
        <Ionicons name={icon} size={20} color={iconColor} />
      </View>
      <View>
        <Text style={[styles.settingText, { color }]}>{title}</Text>
        {subtitle ? <Text style={styles.settingSubtext}>{subtitle}</Text> : null}
      </View>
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
        <View style={styles.headerKickerRow}>
          <View style={styles.headerKickerDot} />
          <Text style={styles.headerSubtitle}>ATHLETE PREFERENCES</Text>
        </View>
        <Text style={styles.headerTitle}>Settings</Text>
      </View>

      {/* Account Profile Card */}
      <View style={styles.section}>
        <Text style={styles.sectionHeader}>Athlete Account</Text>
        <View style={styles.card}>
          <View style={styles.accountInfo}>
            <View style={styles.avatarWrapper}>
              <Ionicons name="person" size={26} color="#00F2FE" />
            </View>
            <View style={styles.accountDetails}>
              <View style={styles.tierBadgeRow}>
                <Text style={styles.emailLabel}>AUTHENTICATED</Text>
                <View style={styles.tierBadge}>
                  <Text style={styles.tierBadgeText}>PRO ANALYST</Text>
                </View>
              </View>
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
              <TouchableOpacity 
                style={styles.saveNameButton} 
                onPress={handleSaveName} 
                disabled={isSavingName} 
                activeOpacity={0.8}
              >
                {isSavingName ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <View style={styles.saveBtnContent}>
                    <Ionicons name="checkmark" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
                    <Text style={styles.saveNameText}>Save</Text>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>

      {/* Live System Diagnostics Panel */}
      <View style={styles.section}>
        <Text style={styles.sectionHeader}>Engine Telemetry</Text>
        <View style={styles.telemetryCard}>
          <View style={styles.telemetryItem}>
            <View style={styles.telemetryIconRow}>
              <Ionicons name="sparkles" size={15} color="#00F2FE" />
              <Text style={styles.telemetryLabel}>AI VISION</Text>
            </View>
            <Text style={[styles.telemetryVal, { color: '#00F2FE' }]}>Gemini 3.8</Text>
          </View>

          <View style={styles.telemetryDivider} />

          <View style={styles.telemetryItem}>
            <View style={styles.telemetryIconRow}>
              <Ionicons name="cloud-done-outline" size={15} color="#10B981" />
              <Text style={styles.telemetryLabel}>CLOUD SYNC</Text>
            </View>
            <Text style={[styles.telemetryVal, { color: '#10B981' }]}>Connected</Text>
          </View>

          <View style={styles.telemetryDivider} />

          <View style={styles.telemetryItem}>
            <View style={styles.telemetryIconRow}>
              <Ionicons name="shield-checkmark-outline" size={15} color="#A78BFA" />
              <Text style={styles.telemetryLabel}>SECURITY</Text>
            </View>
            <Text style={[styles.telemetryVal, { color: '#A78BFA' }]}>Encrypted</Text>
          </View>
        </View>
      </View>

      {/* Support & Resources */}
      <View style={styles.section}>
        <Text style={styles.sectionHeader}>Support & Resources</Text>
        <View style={styles.card}>
          <SettingItem 
            icon="help-circle-outline"
            iconColor="#00F2FE"
            title="Help & Support" 
            subtitle="Contact coaching tech support"
            onPress={() => Alert.alert(
              'Help & Support', 
              'Email me at the.mechanalytix.standard@gmail.com if you have any questions or need help navigating through the app.\n\nYou can also email me if you want a feature added to the app and I’ll do my best to add it!'
            )} 
          />
        </View>
      </View>

      {/* Sign Out Action */}
      <View style={[styles.section, styles.logoutSection]}>
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.8}>
          <Ionicons name="log-out-outline" size={20} color="#F87171" />
          <Text style={styles.logoutText}>Sign Out of Session</Text>
        </TouchableOpacity>
      </View>
      
      <Text style={styles.versionText}>Throwmetrix Telemetry v1.0.0</Text>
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
  headerKickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  headerKickerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00F2FE',
    marginRight: 6,
  },
  headerSubtitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#00F2FE',
    letterSpacing: 1.5,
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
    fontWeight: '800',
    color: '#64748B',
    textTransform: 'uppercase',
    marginBottom: 10,
    letterSpacing: 1.2,
  },
  card: {
    backgroundColor: '#0F172A',
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.22)',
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
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 242, 254, 0.12)',
    borderWidth: 1.5,
    borderColor: 'rgba(0, 242, 254, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#00F2FE',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  accountDetails: {
    marginLeft: 14,
    flex: 1,
  },
  tierBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  emailLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 1,
    marginRight: 8,
  },
  tierBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
    borderRadius: 6,
    paddingVertical: 1,
    paddingHorizontal: 6,
  },
  tierBadgeText: {
    color: '#10B981',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  emailText: {
    fontSize: 15,
    color: '#F8FAFC',
    fontWeight: '700',
  },
  profileEditContainer: {
    padding: 18,
    paddingTop: 14,
  },
  label: {
    fontSize: 10,
    color: '#94A3B8',
    marginBottom: 8,
    fontWeight: '800',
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
    borderRadius: 12,
    fontSize: 15,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
    marginRight: 10,
  },
  saveNameButton: {
    backgroundColor: '#0284C7',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#38BDF8',
    shadowColor: '#0284C7',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
  },
  saveBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  saveNameText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 14,
  },
  telemetryCard: {
    flexDirection: 'row',
    backgroundColor: '#0F172A',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.22)',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  telemetryItem: {
    alignItems: 'center',
    flex: 1,
  },
  telemetryIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  telemetryLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#64748B',
    letterSpacing: 0.8,
    marginLeft: 4,
  },
  telemetryVal: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  telemetryDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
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
    flex: 1,
  },
  settingIconWrapper: {
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
    borderWidth: 1,
  },
  settingText: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 2,
  },
  settingSubtext: {
    fontSize: 12,
    color: '#64748B',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
  },
  logoutSection: {
    marginTop: 8,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    paddingVertical: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  logoutText: {
    color: '#F87171',
    fontSize: 15,
    fontWeight: '800',
    marginLeft: 8,
    letterSpacing: 0.3,
  },
  versionText: {
    textAlign: 'center',
    color: '#475569',
    fontSize: 12,
    marginTop: 20,
    marginBottom: 20,
    fontWeight: '600',
    letterSpacing: 0.5,
  }
});

export default SettingsScreen;

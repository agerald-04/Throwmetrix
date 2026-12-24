import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { VideoView, useVideoPlayer } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';

const { width } = Dimensions.get('window');

const ThrowDetailsScreen = ({ navigation, route }) => {
  const { throwData } = route.params || {};

  const player = useVideoPlayer(throwData?.mediaURL ?? "", (player) => {
    if (throwData?.mediaURL) {
      player.loop = true;
      player.play();
    }
  });

  if (!throwData) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#080B11" />
        <View style={styles.emptyContainer}>
          <Ionicons name="alert-circle-outline" size={48} color="#64748B" />
          <Text style={styles.errorText}>No throw data found.</Text>
          <TouchableOpacity style={styles.backBtnSimple} onPress={() => navigation.goBack()}>
            <Text style={styles.backBtnText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#080B11" />
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color="#00F2FE" />
          <Text style={styles.headerTitle}>Throw Details</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Video Player Section */}
        <View style={styles.videoContainer}>
          <VideoView 
            style={styles.video} 
            player={player} 
            allowsFullscreen 
            contentFit="contain" 
          />
        </View>

        {/* Info Card */}
        <View style={styles.infoCard}>
          <View style={styles.infoRow}>
            <View style={styles.iconWrapper}>
              <Ionicons name="pricetag-outline" size={18} color="#00F2FE" />
            </View>
            <View style={styles.infoTextGroup}>
              <Text style={styles.infoLabel}>THROW NAME</Text>
              <Text style={styles.throwName}>{throwData.name || 'Unnamed Throw'}</Text>
            </View>
          </View>
          
          <View style={styles.divider} />

          <View style={styles.metaRow}>
            <View style={styles.metaCol}>
              <Text style={styles.infoLabel}>DISCIPLINE</Text>
              <View style={styles.folderPill}>
                <Ionicons name="folder-outline" size={14} color="#00F2FE" style={{ marginRight: 6 }} />
                <Text style={styles.folderText}>{throwData.folder}</Text>
              </View>
            </View>

            <View style={styles.metaCol}>
              <Text style={styles.infoLabel}>DATE LOGGED</Text>
              <View style={styles.dateRow}>
                <Ionicons name="calendar-outline" size={14} color="#94A3B8" style={{ marginRight: 6 }} />
                <Text style={styles.dateText}>
                  {throwData.createdAt ? new Date(throwData.createdAt).toLocaleDateString() : 'Unknown Date'}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* AI Analysis Section */}
        <View style={styles.feedbackCard}>
          <View style={styles.feedbackHeader}>
            <View style={styles.feedbackIconBadge}>
              <Ionicons name="analytics" size={20} color="#00F2FE" />
            </View>
            <Text style={styles.feedbackTitle}>Throwmetrix Analysis</Text>
          </View>
          <Text style={styles.feedbackText}>{throwData.analysis || "No analysis available for this throw."}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080B11',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 30,
  },
  errorText: {
    color: '#94A3B8',
    fontSize: 16,
    marginTop: 12,
    marginBottom: 20,
  },
  backBtnSimple: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: '#0F172A',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.3)',
  },
  backBtnText: {
    color: '#00F2FE',
    fontWeight: '700',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.2)',
    elevation: 8,
    shadowColor: '#00F2FE',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#F8FAFC',
    marginLeft: 14,
    letterSpacing: 0.3,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  videoContainer: {
    width: "100%",
    height: 260,
    borderRadius: 16,
    backgroundColor: '#000',
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(56, 189, 248, 0.35)',
    marginBottom: 20,
    elevation: 8,
    shadowColor: '#00F2FE',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
  },
  video: {
    flex: 1,
  },
  infoCard: {
    backgroundColor: '#0F172A',
    padding: 20,
    borderRadius: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.2)',
    shadowColor: '#00F2FE',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 4,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconWrapper: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 242, 254, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(0, 242, 254, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  infoTextGroup: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
    letterSpacing: 1.2,
    marginBottom: 2,
  },
  throwName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    marginVertical: 16,
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metaCol: {
    flex: 1,
  },
  folderPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0, 242, 254, 0.1)',
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 8,
    marginTop: 4,
    borderWidth: 1,
    borderColor: 'rgba(0, 242, 254, 0.25)',
  },
  folderText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#00F2FE',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  dateText: {
    fontSize: 13,
    color: '#94A3B8',
    fontWeight: '500',
  },
  feedbackCard: {
    backgroundColor: '#0F172A',
    padding: 22,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
    shadowColor: '#00F2FE',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 6,
  },
  feedbackHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  feedbackIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: 'rgba(0, 242, 254, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(0, 242, 254, 0.25)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  feedbackTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#F8FAFC',
  },
  feedbackText: {
    fontSize: 15,
    color: '#E2E8F0',
    lineHeight: 24,
  },
});

export default ThrowDetailsScreen;

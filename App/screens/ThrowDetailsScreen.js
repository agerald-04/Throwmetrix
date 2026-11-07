import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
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
        <Text style={styles.errorText}>No data found for this throw.</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#FFF3CE" />
          <Text style={styles.headerTitle}>Throw Details</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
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
            <Ionicons name="pricetag-outline" size={20} color="#D87F00" />
            <Text style={styles.throwName}>{throwData.name || 'Unnamed Throw'}</Text>
          </View>
          
          <View style={styles.infoRow}>
            <Ionicons name="folder-outline" size={20} color="#D87F00" />
            <Text style={styles.folderText}>Folder: {throwData.folder}</Text>
          </View>

          <View style={styles.infoRow}>
            <Ionicons name="calendar-outline" size={20} color="#D87F00" />
            <Text style={styles.dateText}>
              {throwData.createdAt ? new Date(throwData.createdAt).toLocaleDateString() : 'Unknown Date'}
            </Text>
          </View>
        </View>

        {/* AI Analysis Section */}
        <View style={styles.feedbackCard}>
          <View style={styles.feedbackHeader}>
            <Ionicons name="analytics" size={24} color="#D87F00" />
            <Text style={styles.feedbackTitle}>AI Feedback</Text>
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
    backgroundColor: '#120A2C',
  },
  header: {
    padding: 20,
    paddingTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#201140',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    elevation: 8,
    shadowColor: '#00FFFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF3CE',
    marginLeft: 15,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  videoContainer: {
    width: "100%",
    height: 250,
    borderRadius: 15,
    backgroundColor: '#000',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(216, 127, 0, 0.5)',
    marginBottom: 20,
    elevation: 10,
    shadowColor: '#D87F00',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
  },
  video: {
    flex: 1,
  },
  infoCard: {
    backgroundColor: 'rgba(40, 20, 80, 0.6)',
    padding: 20,
    borderRadius: 15,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(100, 200, 255, 0.1)',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  throwName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFF3CE',
    marginLeft: 10,
  },
  folderText: {
    fontSize: 16,
    color: '#E0E0E0',
    marginLeft: 10,
  },
  dateText: {
    fontSize: 16,
    color: '#9CA3AF',
    marginLeft: 10,
  },
  feedbackCard: {
    backgroundColor: 'rgba(40, 20, 80, 0.6)',
    padding: 20,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(216, 127, 0, 0.3)',
  },
  feedbackHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  feedbackTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#D87F00',
    marginLeft: 10,
  },
  feedbackText: {
    fontSize: 16,
    color: '#FFF3CE',
    lineHeight: 24,
  },
  errorText: {
    color: '#FFF3CE',
    fontSize: 18,
    textAlign: 'center',
    marginTop: 50,
  },
});

export default ThrowDetailsScreen;
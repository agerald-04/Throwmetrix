import React, { useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  StyleSheet,
  Modal,
  TextInput,
  StatusBar,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { VideoView, useVideoPlayer } from "expo-video";
import * as FileSystem from "expo-file-system/legacy";
import { Ionicons } from '@expo/vector-icons';
import { analyzeThrowTechnique, isSupportedThrow, detectThrowDiscipline } from "../services/geminiService";
import { auth, database, storage } from '../config/firebaseConfig';
import { ref, push, set } from 'firebase/database';
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';

const FOLDERS = ['Discus', 'Shotput', 'Javelin', 'Uncategorized'];

const AnalysisScreen = ({ navigation, route }) => {
  const { videoUri, throwType } = route.params || {};
  const [feedback, setFeedback] = useState(null);
  const [status, setStatus] = useState("not_started"); // not_started | in_progress | completed
  
  // Save state
  const [modalVisible, setModalVisible] = useState(false);
  const [videoName, setVideoName] = useState("");
  const [selectedFolder, setSelectedFolder] = useState("Uncategorized");
  const [isSaving, setIsSaving] = useState(false);

  const player = useVideoPlayer(videoUri ?? "", (player) => {
    if (videoUri) {
      player.loop = true;
      player.play();
    }
  });

  const handleAnalyze = async () => {
    if (!videoUri) return;
    setStatus("in_progress");

    try {
      const base64Video = await FileSystem.readAsStringAsync(videoUri, {
        encoding: 'base64',
      });

      const resultText = await analyzeThrowTechnique(base64Video, "video/mp4");
      setFeedback(resultText);
      setStatus("completed");
      
      // Auto-detect folder only if it is a supported throwing event
      const detectedFolder = detectThrowDiscipline(resultText);
      setSelectedFolder(detectedFolder);

    } catch (err) {
      console.error(err);
      Alert.alert(
        "Analysis Failed",
        "Could not process the video. Make sure your API key is set and try again."
      );
      setStatus("not_started");
    }
  };

  const handleSave = async () => {
    if (!videoName.trim()) {
      Alert.alert("Required", "Please enter a name for this throw.");
      return;
    }
    if (!auth.currentUser) {
      Alert.alert("Error", "You must be logged in to save.");
      return;
    }

    setIsSaving(true);
    try {
      // 1. Upload Video
      const blob = await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.onload = function () {
          resolve(xhr.response);
        };
        xhr.onerror = function (e) {
          console.error(e);
          reject(new TypeError("Network request failed"));
        };
        xhr.responseType = "blob";
        xhr.open("GET", videoUri, true);
        xhr.send(null);
      });
      const fileName = `throws/${auth.currentUser.uid}/${Date.now()}.mp4`;
      const sRef = storageRef(storage, fileName);
      
      await uploadBytes(sRef, blob, { contentType: 'video/mp4' });
      if (typeof blob.close === 'function') {
        blob.close();
      }
      const downloadURL = await getDownloadURL(sRef);

      // 2. Save to Database
      const dbRef = ref(database, `users/${auth.currentUser.uid}/throws/${selectedFolder}`);
      const newThrowRef = push(dbRef);
      await set(newThrowRef, {
        name: videoName.trim(),
        mediaURL: downloadURL,
        mimeType: 'video/mp4',
        analysis: feedback,
        createdAt: Date.now()
      });

      setModalVisible(false);
      Alert.alert("Success", "Your throw analysis has been saved!", [
        { text: "OK", onPress: () => { player.pause(); navigation.navigate("Home"); } }
      ]);
    } catch (error) {
      console.error("Save Error:", error);
      Alert.alert("Error", "Failed to save the video. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#080B11" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton} activeOpacity={0.7}>
          <Ionicons name="arrow-back" size={24} color="#00F2FE" />
          <Text style={styles.headerTitle}>Analyze Throw</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.videoContainer}>
          <VideoView style={styles.video} player={player} allowsFullscreen contentFit="contain" />
        </View>

        <View style={styles.supportedBadge}>
          <Ionicons name="information-circle-outline" size={16} color="#00F2FE" style={{ marginRight: 6 }} />
          <Text style={styles.supportedText}>
            Specialized for Shot Put, Discus & Javelin analysis
          </Text>
        </View>

        {status === "not_started" && (
          <TouchableOpacity style={styles.analyzeButton} onPress={handleAnalyze} activeOpacity={0.85}>
            <Ionicons name="sparkles" size={22} color="#00F2FE" style={{ marginRight: 10 }} />
            <Text style={styles.buttonText}>Analyze</Text>
          </TouchableOpacity>
        )}

        {status === "in_progress" && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#00F2FE" />
            <Text style={styles.loadingText}>Your video is being processed...</Text>
          </View>
        )}

        {status === "completed" && feedback && (
          <View style={[
            styles.feedbackCard,
            !isSupportedThrow(feedback) && styles.unsupportedCard,
          ]}>
            <View style={styles.feedbackHeader}>
              <View style={[
                styles.feedbackIconBadge,
                !isSupportedThrow(feedback) && styles.unsupportedIconBadge,
              ]}>
                <Ionicons 
                  name={isSupportedThrow(feedback) ? "analytics" : "alert-circle"} 
                  size={20} 
                  color={isSupportedThrow(feedback) ? "#00F2FE" : "#FB923C"} 
                />
              </View>
              <Text style={[
                styles.feedbackTitle,
                !isSupportedThrow(feedback) && styles.unsupportedTitle,
              ]}>
                {isSupportedThrow(feedback) ? "Throwmetrix Analysis" : "Unsupported Video"}
              </Text>
            </View>
            <Text style={styles.feedbackText}>{feedback}</Text>
            
            {isSupportedThrow(feedback) ? (
              <TouchableOpacity style={styles.saveButton} onPress={() => setModalVisible(true)} activeOpacity={0.85}>
                <Ionicons name="save-outline" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                <Text style={styles.saveButtonText}>Save to Logs</Text>
              </TouchableOpacity>
            ) : (
              <View style={styles.unsupportedActions}>
                <TouchableOpacity 
                  style={styles.retryButton} 
                  onPress={() => navigation.goBack()} 
                  activeOpacity={0.85}
                >
                  <Ionicons name="videocam-outline" size={20} color="#FFFFFF" style={{ marginRight: 8 }} />
                  <Text style={styles.retryButtonText}>Choose Throwing Video</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={styles.secondarySaveButton} 
                  onPress={() => setModalVisible(true)} 
                  activeOpacity={0.85}
                >
                  <Ionicons name="save-outline" size={18} color="#94A3B8" style={{ marginRight: 6 }} />
                  <Text style={styles.secondarySaveButtonText}>Save to Uncategorized</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Save Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Save Throw Log</Text>
            
            <Text style={styles.label}>THROW NAME</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. PR Attempt, High Release Drill"
              placeholderTextColor="#475569"
              value={videoName}
              onChangeText={setVideoName}
            />

            <Text style={styles.label}>DISCIPLINE CATEGORY</Text>
            <View style={styles.folderSelection}>
              <View style={[styles.folderOption, styles.folderOptionSelected, { width: '100%' }]}>
                <Ionicons name="folder" size={18} color="#00F2FE" style={{ marginRight: 8 }} />
                <Text style={styles.folderOptionTextSelected}>
                  {selectedFolder}
                </Text>
              </View>
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity 
                style={styles.cancelButton} 
                onPress={() => setModalVisible(false)}
                disabled={isSaving}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.confirmButton} 
                onPress={handleSave}
                disabled={isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.confirmButtonText}>Confirm Save</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#080B11' },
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
  backButton: { flexDirection: 'row', alignItems: 'center' },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#F8FAFC',
    marginLeft: 14,
    letterSpacing: 0.3,
  },
  content: { padding: 20, paddingBottom: 40 },
  videoContainer: {
    width: "100%", 
    height: 260, 
    borderRadius: 16, 
    backgroundColor: '#000',
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(56, 189, 248, 0.35)',
    elevation: 8,
    shadowColor: '#00F2FE',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 10,
  },
  video: { width: "100%", height: "100%" },
  analyzeButton: { 
    backgroundColor: '#0284C7', 
    padding: 18, 
    borderRadius: 14, 
    alignItems: "center", 
    marginTop: 26,
    flexDirection: 'row',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#38BDF8',
    elevation: 8,
    shadowColor: '#0284C7',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
  },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: "800", letterSpacing: 0.3 },
  loadingContainer: { 
    marginTop: 40, 
    alignItems: "center",
    backgroundColor: '#0F172A',
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.2)',
  },
  loadingText: { 
    marginTop: 15, 
    fontSize: 15, 
    color: '#00F2FE', 
    fontWeight: '700',
    textAlign: 'center',
  },
  feedbackCard: { 
    marginTop: 26, 
    padding: 22, 
    backgroundColor: '#0F172A', 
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
    color: '#E2E8F0', 
    fontSize: 15, 
    lineHeight: 24,
  },
  saveButton: {
    backgroundColor: '#0284C7',
    marginTop: 20,
    padding: 15,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#38BDF8',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 400,
    backgroundColor: '#0F172A',
    borderRadius: 20,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
    elevation: 20,
    shadowColor: '#00F2FE',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#F8FAFC',
    marginBottom: 20,
    textAlign: 'center',
  },
  label: {
    fontSize: 11,
    color: '#94A3B8',
    marginBottom: 8,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  input: {
    backgroundColor: 'rgba(8, 11, 17, 0.85)',
    color: '#F8FAFC',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 12,
    fontSize: 15,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.22)',
  },
  folderSelection: {
    marginBottom: 26,
  },
  folderOption: {
    flexDirection: 'row',
    backgroundColor: 'rgba(8, 11, 17, 0.85)',
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.2)',
  },
  folderOptionSelected: {
    backgroundColor: 'rgba(0, 242, 254, 0.08)',
    borderColor: 'rgba(0, 242, 254, 0.4)',
  },
  folderOptionTextSelected: {
    color: '#00F2FE',
    fontWeight: '700',
    fontSize: 16,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cancelButton: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    backgroundColor: 'transparent',
    alignItems: 'center',
    marginRight: 10,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.4)',
  },
  cancelButtonText: {
    color: '#F87171',
    fontWeight: '700',
    fontSize: 15,
  },
  confirmButton: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#0284C7',
    alignItems: 'center',
    marginLeft: 10,
    borderWidth: 1,
    borderColor: '#38BDF8',
  },
  confirmButtonText: {
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 15,
  },
  supportedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: 'rgba(0, 242, 254, 0.08)',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(0, 242, 254, 0.25)',
  },
  supportedText: {
    color: '#38BDF8',
    fontSize: 13,
    fontWeight: '600',
  },
  unsupportedCard: {
    borderColor: 'rgba(251, 146, 60, 0.35)',
    shadowColor: '#FB923C',
  },
  unsupportedIconBadge: {
    backgroundColor: 'rgba(251, 146, 60, 0.1)',
    borderColor: 'rgba(251, 146, 60, 0.3)',
  },
  unsupportedTitle: {
    color: '#FB923C',
  },
  unsupportedActions: {
    marginTop: 20,
    gap: 12,
  },
  retryButton: {
    backgroundColor: '#0284C7',
    padding: 15,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#38BDF8',
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  secondarySaveButton: {
    padding: 13,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.2)',
  },
  secondarySaveButtonText: {
    color: '#94A3B8',
    fontSize: 14,
    fontWeight: '600',
  },
});

export default AnalysisScreen;

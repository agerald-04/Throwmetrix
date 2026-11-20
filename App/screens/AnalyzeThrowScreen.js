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
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { VideoView, useVideoPlayer } from "expo-video";
import * as FileSystem from "expo-file-system/legacy";
import { Ionicons } from '@expo/vector-icons';
import { analyzeThrowTechnique } from "../services/geminiService";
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
      
      // Attempt to auto-detect folder
      const lowerResult = resultText.toLowerCase();
      if (lowerResult.includes("discus")) setSelectedFolder("Discus");
      else if (lowerResult.includes("shot put") || lowerResult.includes("shotput")) setSelectedFolder("Shotput");
      else if (lowerResult.includes("javelin")) setSelectedFolder("Javelin");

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
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#FFF3CE" />
          <Text style={styles.headerTitle}>Analyze Throw</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.videoContainer}>
          <VideoView style={styles.video} player={player} allowsFullscreen contentFit="contain" />
        </View>

        {status === "not_started" && (
          <TouchableOpacity style={styles.analyzeButton} onPress={handleAnalyze}>
            <Ionicons name="sparkles" size={24} color="#FFF3CE" style={{ marginRight: 10 }} />
            <Text style={styles.buttonText}>Start AI Analysis</Text>
          </TouchableOpacity>
        )}

        {status === "in_progress" && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#D87F00" />
            <Text style={styles.loadingText}>Gemini is analyzing your technique...</Text>
          </View>
        )}

        {status === "completed" && feedback && (
          <View style={styles.feedbackCard}>
            <View style={styles.feedbackHeader}>
              <Ionicons name="analytics" size={24} color="#D87F00" />
              <Text style={styles.feedbackTitle}>AI Feedback</Text>
            </View>
            <Text style={styles.feedbackText}>{feedback}</Text>
            
            <TouchableOpacity style={styles.saveButton} onPress={() => setModalVisible(true)}>
              <Ionicons name="save-outline" size={20} color="#FFF3CE" style={{ marginRight: 8 }} />
              <Text style={styles.buttonText}>Save to Folder</Text>
            </TouchableOpacity>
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
            <Text style={styles.modalTitle}>Save Throw</Text>
            
            <Text style={styles.label}>Name your throw</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. PR Attempt, Bad Release..."
              placeholderTextColor="#9CA3AF"
              value={videoName}
              onChangeText={setVideoName}
            />

            <Text style={styles.label}>Folder (Auto-detected)</Text>
            <View style={styles.folderSelection}>
              <View style={[styles.folderOption, styles.folderOptionSelected, { width: '100%' }]}>
                <Text style={[styles.folderOptionText, styles.folderOptionTextSelected, { fontSize: 18 }]}>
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
                  <ActivityIndicator size="small" color="#FFF3CE" />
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
  container: { flex: 1, backgroundColor: '#120A2C' },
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
  backButton: { flexDirection: 'row', alignItems: 'center' },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#FFF3CE',
    marginLeft: 15,
  },
  content: { padding: 20, paddingBottom: 40 },
  videoContainer: {
    width: "100%", 
    height: 250, 
    borderRadius: 15, 
    backgroundColor: '#000',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'rgba(216, 127, 0, 0.5)',
    elevation: 10,
    shadowColor: '#D87F00',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  video: { width: "100%", height: "100%" },
  analyzeButton: { 
    backgroundColor: '#D87F00', 
    padding: 18, 
    borderRadius: 12, 
    alignItems: "center", 
    marginTop: 30,
    flexDirection: 'row',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#FFA500',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 6,
  },
  buttonText: { color: '#FFF3CE', fontSize: 18, fontWeight: "bold" },
  loadingContainer: { marginTop: 40, alignItems: "center" },
  loadingText: { marginTop: 15, fontSize: 16, color: '#D87F00', fontWeight: 'bold' },
  feedbackCard: { 
    marginTop: 30, 
    padding: 20, 
    backgroundColor: 'rgba(40, 20, 80, 0.7)', 
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(100, 200, 255, 0.2)',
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
  feedbackText: { color: '#FFF3CE', fontSize: 16, lineHeight: 24 },
  saveButton: {
    backgroundColor: '#201140',
    marginTop: 20,
    padding: 15,
    borderRadius: 10,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#D87F00',
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    backgroundColor: '#201140',
    borderRadius: 20,
    padding: 25,
    borderWidth: 1,
    borderColor: 'rgba(100, 200, 255, 0.3)',
    elevation: 20,
    shadowColor: '#00FFFF',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 15,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#D87F00',
    marginBottom: 20,
    textAlign: 'center',
  },
  label: {
    fontSize: 16,
    color: '#FFF3CE',
    marginBottom: 8,
    fontWeight: 'bold',
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    color: '#FFF3CE',
    padding: 15,
    borderRadius: 10,
    fontSize: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  folderSelection: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  folderOption: {
    width: '48%',
    backgroundColor: 'rgba(255,255,255,0.05)',
    padding: 12,
    borderRadius: 8,
    marginBottom: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  folderOptionSelected: {
    backgroundColor: 'rgba(216, 127, 0, 0.2)',
    borderColor: '#D87F00',
  },
  folderOptionText: {
    color: '#9CA3AF',
    fontWeight: 'bold',
  },
  folderOptionTextSelected: {
    color: '#D87F00',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cancelButton: {
    flex: 1,
    padding: 15,
    borderRadius: 10,
    backgroundColor: 'transparent',
    alignItems: 'center',
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#FF6347',
  },
  cancelButtonText: {
    color: '#FF6347',
    fontWeight: 'bold',
    fontSize: 16,
  },
  confirmButton: {
    flex: 1,
    padding: 15,
    borderRadius: 10,
    backgroundColor: '#D87F00',
    alignItems: 'center',
    marginLeft: 10,
  },
  confirmButtonText: {
    color: '#FFF3CE',
    fontWeight: 'bold',
    fontSize: 16,
  },
});

export default AnalysisScreen;
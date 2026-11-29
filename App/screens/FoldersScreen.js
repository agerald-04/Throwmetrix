import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ScrollView, ActivityIndicator, Image, Alert, StatusBar } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useVideoPlayer, VideoView } from 'expo-video';
import { auth, database, storage } from '../config/firebaseConfig';
import { ref, onValue, remove } from 'firebase/database';
import { ref as storageRef, deleteObject } from 'firebase/storage';

const VideoItem = ({ uri, style }) => {
  const player = useVideoPlayer(uri || "", (player) => {
    if (uri) {
      player.loop = true;
    }
  });

  if (!uri) return null;

  return (
    <VideoView 
      player={player} 
      style={style} 
      contentFit="contain" 
      allowsFullscreen 
      allowsPictureInPicture
    />
  );
};

const FoldersScreen = () => {
  const [selectedFolder, setSelectedFolder] = useState(null);
  const [folderData, setFolderData] = useState([]);
  const [loading, setLoading] = useState(false);

  const folders = [
    { name: 'Discus', icon: require('../assets/disc.jpg'), color: '#00F2FE' },
    { name: 'Shotput', icon: require('../assets/shot.jpg'), color: '#38BDF8' }, 
    { name: 'Javelin', icon: require('../assets/jav.jpg'), color: '#818CF8' }, 
    { name: 'Uncategorized', icon: 'folder-open-outline', color: '#94A3B8' }
  ];

  useEffect(() => {
    if (selectedFolder && auth.currentUser) {
      setLoading(true);
      const dbRef = ref(database, `users/${auth.currentUser.uid}/throws/${selectedFolder}`);
      
      const unsubscribe = onValue(dbRef, (snapshot) => {
        const data = snapshot.val();
        const loadedThrows = [];
        if (data) {
          Object.keys(data).forEach(key => {
            loadedThrows.push({ id: key, ...data[key] });
          });
        }
        
        loadedThrows.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        setFolderData(loadedThrows);
        setLoading(false);
      }, (error) => {
        console.error("Firebase read error:", error);
        setLoading(false);
        Alert.alert("Error", "Failed to load folder data.");
      });

      return () => unsubscribe();
    }
  }, [selectedFolder]);

  const handleDelete = (item) => {
    Alert.alert(
      "Delete Analysis",
      "Are you sure you want to delete this saved throw?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              if (!auth.currentUser) return;
              
              const dbRef = ref(database, `users/${auth.currentUser.uid}/throws/${selectedFolder}/${item.id}`);
              await remove(dbRef);

              if (item.mediaURL) {
                try {
                  const fileRef = storageRef(storage, item.mediaURL);
                  await deleteObject(fileRef);
                } catch (storageErr) {
                  console.warn("File cleanup failed (might be already deleted):", storageErr);
                }
              }
            } catch (error) {
              console.error("Delete error:", error);
              Alert.alert("Error", "Failed to delete item.");
            }
          }
        }
      ]
    );
  };

  const renderFolder = (folder) => (
    <TouchableOpacity 
      key={folder.name} 
      style={styles.folderCard} 
      onPress={() => setSelectedFolder(folder.name)}
      activeOpacity={0.8}
    >
      <View style={styles.folderIconContainer}>
        {typeof folder.icon === 'string' ? (
          <Ionicons name={folder.icon} size={36} color={folder.color} />
        ) : (
          <Image source={folder.icon} style={styles.folderImage} />
        )}
      </View>
      <Text style={styles.folderName}>{folder.name}</Text>
      <Text style={styles.folderSubtitle}>View discipline logs</Text>
    </TouchableOpacity>
  );

  const renderThrowItem = ({ item }) => (
    <View style={styles.throwItem}>
      <View style={styles.itemHeader}>
        <View style={styles.titleContainer}>
          <Text style={styles.throwName}>{item.name || "Unnamed Throw"}</Text>
          <Text style={styles.throwDate}>
            {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Just now'}
          </Text>
        </View>
        <TouchableOpacity onPress={() => handleDelete(item)} style={styles.deleteButton} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="trash-outline" size={20} color="#F87171" />
        </TouchableOpacity>
      </View>

      {item.mediaURL && (
        <View style={styles.mediaContainer}>
          {item.mimeType && item.mimeType.startsWith('video') ? (
            <VideoItem uri={item.mediaURL} style={styles.media} />
          ) : (
            <Image source={{ uri: item.mediaURL }} style={styles.media} resizeMode="contain" />
          )}
        </View>
      )}

      {item.analysis ? (
        <View style={styles.analysisContainer}>
          <View style={styles.analysisHeaderRow}>
            <Ionicons name="analytics" size={16} color="#00F2FE" style={{ marginRight: 6 }} />
            <Text style={styles.analysisHeaderTitle}>Coaching Feedback</Text>
          </View>
          <Text style={styles.throwAnalysis}>{item.analysis}</Text>
        </View>
      ) : null}
    </View>
  );

  if (selectedFolder) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#080B11" />
        <View style={styles.header}> 
          <TouchableOpacity onPress={() => setSelectedFolder(null)} style={styles.backButton} activeOpacity={0.7}>
            <Ionicons name="arrow-back" size={24} color="#00F2FE" />
            <Text style={styles.headerTitle}>{selectedFolder} Throws</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#00F2FE" style={{ marginTop: 40 }} />
        ) : (
          <FlatList
            data={folderData}
            renderItem={renderThrowItem}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="folder-open-outline" size={48} color="#475569" style={{ marginBottom: 12 }} />
                <Text style={styles.emptyText}>No throws saved in {selectedFolder} yet.</Text>
              </View>
            }
          />
        )}
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
      <StatusBar barStyle="light-content" backgroundColor="#080B11" />
      <View style={styles.screenHeader}>
        <Text style={styles.screenSubtitle}>CATEGORIES</Text>
        <Text style={styles.screenTitle}>Throw Folders</Text>
      </View>
      
      <View style={styles.foldersGrid}>
        {folders.map(renderFolder)}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#080B11' },
  scrollContent: { paddingBottom: 30 },
  screenHeader: {
    paddingHorizontal: 20,
    paddingTop: 60,
    marginBottom: 20,
  },
  screenSubtitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#00F2FE',
    letterSpacing: 1.4,
    marginBottom: 4,
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: 0.3,
  },
  foldersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  folderCard: {
    width: '48%',
    backgroundColor: '#0F172A',
    paddingVertical: 22,
    paddingHorizontal: 14,
    borderRadius: 18,
    alignItems: 'center',
    marginBottom: 16,
    elevation: 4,
    shadowColor: '#00F2FE',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    borderWidth: 1, 
    borderColor: 'rgba(56, 189, 248, 0.2)',
  },
  folderIconContainer: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(8, 11, 17, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(56, 189, 248, 0.3)',
    overflow: 'hidden',
  },
  folderImage: {
    width: '100%',
    height: '100%',
  },
  folderName: {
    fontSize: 17,
    fontWeight: '800',
    color: '#F8FAFC',
    textAlign: 'center',
    marginBottom: 2,
  },
  folderSubtitle: {
    fontSize: 11,
    color: '#64748B',
    textAlign: 'center',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingTop: 54,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    elevation: 8,
    shadowColor: '#00F2FE',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.2)',
    marginBottom: 16,
  },
  backButton: { flexDirection: 'row', alignItems: 'center' },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#F8FAFC',
    marginLeft: 14,
    letterSpacing: 0.3,
  },
  listContent: { paddingHorizontal: 16, paddingBottom: 24 },
  throwItem: {
    backgroundColor: '#0F172A',
    padding: 18,
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.2)',
    borderLeftWidth: 4,
    borderLeftColor: '#00F2FE',
    elevation: 6,
    shadowColor: '#00F2FE',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  titleContainer: {
    flex: 1,
    marginRight: 10,
  },
  throwName: { 
    fontSize: 18, 
    fontWeight: '800', 
    color: '#F8FAFC',
    marginBottom: 4,
  },
  throwDate: { 
    fontSize: 12, 
    color: '#64748B',
    fontWeight: '500',
  },
  deleteButton: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.25)',
  },
  mediaContainer: {
    width: '100%',
    height: 240,
    backgroundColor: '#000',
    borderRadius: 12,
    marginBottom: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
  },
  media: { width: '100%', height: '100%' },
  analysisContainer: {
    backgroundColor: 'rgba(8, 11, 17, 0.7)',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.15)',
  },
  analysisHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  analysisHeaderTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#00F2FE',
    letterSpacing: 0.6,
  },
  throwAnalysis: {
    fontSize: 14,
    color: '#CBD5E1',
    lineHeight: 22,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 50,
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 15,
    color: '#64748B',
  },
});

export default FoldersScreen;

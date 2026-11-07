import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ScrollView, ActivityIndicator, Image, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useVideoPlayer, VideoView } from 'expo-video';
import { auth, database, storage } from '../config/firebaseConfig';
import { ref, onValue, remove } from 'firebase/database';
import { ref as storageRef, deleteObject } from 'firebase/storage';

const VideoItem = ({ uri, style }) => {
  // Use a fallback empty string to prevent undefined source issues which might crash the JSI constructor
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
    { name: 'Discus', icon: require('../assets/disc.jpg'), color: '#D87F00' },
    { name: 'Shotput', icon: require('../assets/shot.jpg'), color: '#FFA500' }, 
    { name: 'Javelin', icon: require('../assets/jav.jpg'), color: '#FFF3CE' }, 
    { name: 'Uncategorized', icon: 'folder-open-outline', color: '#9CA3AF' }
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
    >
      {typeof folder.icon === 'string' ? (
        <Ionicons name={folder.icon} size={40} color={folder.color} />
      ) : (
        <Image source={folder.icon} style={styles.folderImage} />
      )}
      <Text style={styles.folderName}>{folder.name}</Text>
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
        <TouchableOpacity onPress={() => handleDelete(item)} style={styles.deleteButton}>
          <Ionicons name="trash-outline" size={24} color="#FF6347" />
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
      <Text style={styles.throwAnalysis}>{item.analysis || "No analysis available."}</Text>
    </View>
  );

  if (selectedFolder) {
    return (
      <View style={styles.container}>
        <View style={styles.header}> 
          <TouchableOpacity onPress={() => setSelectedFolder(null)} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#FFF3CE" />
            <Text style={styles.headerTitle}>{selectedFolder} Throws</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color="#D87F00" style={{ marginTop: 20 }} />
        ) : (
          <FlatList
            data={folderData}
            renderItem={renderThrowItem}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <Text style={styles.emptyText}>No throws saved in this folder yet.</Text>
            }
          />
        )}
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 20 }}>
      <Text style={styles.screenTitle}>My Throw Logs</Text>
      <View style={styles.foldersGrid}>
        {folders.map(renderFolder)}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#120A2C' },
  screenTitle: {
    fontSize: 30,
    fontWeight: 'bold',
    color: '#FFF3CE',
    margin: 20,
    marginTop: 70,
    textShadowColor: 'rgba(255, 165, 0, 0.7)',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 5,
  },
  foldersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    paddingHorizontal: 10,
  },
  folderCard: {
    width: '45%',
    backgroundColor: 'rgba(40, 20, 80, 0.6)',
    padding: 20,
    borderRadius: 18,
    alignItems: 'center',
    marginBottom: 20,
    elevation: 8,
    shadowColor: '#00FFFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    borderWidth: 1, 
    borderColor: 'rgba(100, 200, 255, 0.2)',
  },
  folderImage: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: '#D87F00',
  },
  folderName: {
    marginTop: 10,
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFF3CE',
    textAlign: 'center'
  },
  header: {
    padding: 20,
    paddingTop: 60,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#201140',
    elevation: 12,
    shadowColor: '#00FFFF',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    marginBottom: 20,
  },
  backButton: { flexDirection: 'row', alignItems: 'center' },
  headerTitle: {
    fontSize: 26,
    fontWeight: 'bold',
    color: '#FFF3CE',
    marginLeft: 15,
  },
  listContent: { paddingHorizontal: 20, paddingBottom: 20 },
  throwItem: {
    backgroundColor: 'rgba(40, 20, 80, 0.8)',
    padding: 20,
    borderRadius: 15,
    marginBottom: 15,
    borderLeftWidth: 8,
    borderLeftColor: '#D87F00',
    elevation: 10,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  titleContainer: {
    flex: 1,
  },
  throwName: { 
    fontSize: 20, 
    fontWeight: 'bold', 
    color: '#FFF3CE',
    marginBottom: 4,
  },
  throwDate: { fontSize: 14, color: '#E0E0E0', fontStyle: 'italic' },
  throwAnalysis: {
    fontSize: 17,
    color: '#FFF3CE',
    lineHeight: 26,
    marginTop: 10,
  },
  emptyText: {
    textAlign: 'center',
    fontSize: 18,
    color: '#9CA3AF',
    marginTop: 40,
    fontStyle: 'italic',
  },
  mediaContainer: {
    width: '100%',
    height: 250,
    backgroundColor: 'rgba(0,0,0,0.8)',
    borderRadius: 10,
    marginBottom: 15,
    overflow: 'hidden',
  },
  media: { width: '100%', height: '100%' },
});

export default FoldersScreen;

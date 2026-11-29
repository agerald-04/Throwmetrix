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
    { 
      name: 'Discus', 
      icon: require('../assets/disc.jpg'), 
      color: '#00F2FE', 
      tag: 'AERODYNAMICS',
      accentBg: 'rgba(0, 242, 254, 0.12)',
      border: 'rgba(0, 242, 254, 0.35)'
    },
    { 
      name: 'Shotput', 
      icon: require('../assets/shot.jpg'), 
      color: '#FB923C', 
      tag: 'EXPLOSIVE POWER',
      accentBg: 'rgba(251, 146, 60, 0.12)',
      border: 'rgba(251, 146, 60, 0.35)'
    }, 
    { 
      name: 'Javelin', 
      icon: require('../assets/jav.jpg'), 
      color: '#2DD4BF', 
      tag: 'LINEAR VELOCITY',
      accentBg: 'rgba(45, 212, 191, 0.12)',
      border: 'rgba(45, 212, 191, 0.35)'
    }, 
    { 
      name: 'Uncategorized', 
      icon: 'folder-open-outline', 
      color: '#A78BFA', 
      tag: 'CUSTOM LOGS',
      accentBg: 'rgba(167, 139, 250, 0.12)',
      border: 'rgba(167, 139, 250, 0.35)'
    }
  ];

  const currentFolderConfig = folders.find(f => f.name === selectedFolder) || folders[3];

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
      style={[styles.folderCard, { borderColor: folder.border }]} 
      onPress={() => setSelectedFolder(folder.name)}
      activeOpacity={0.85}
    >
      {/* Eye-catching top accent bar */}
      <View style={[styles.folderCardTopBar, { backgroundColor: folder.color }]} />

      <View style={[styles.folderIconContainer, { borderColor: folder.color, shadowColor: folder.color }]}>
        {typeof folder.icon === 'string' ? (
          <Ionicons name={folder.icon} size={36} color={folder.color} />
        ) : (
          <Image source={folder.icon} style={styles.folderImage} />
        )}
      </View>

      <Text style={styles.folderName}>{folder.name}</Text>
      
      {/* Telemetry Tag */}
      <View style={[styles.disciplineTag, { backgroundColor: folder.accentBg, borderColor: folder.color }]}>
        <Text style={[styles.disciplineTagText, { color: folder.color }]}>{folder.tag}</Text>
      </View>

      <View style={styles.openRow}>
        <Text style={[styles.openRowText, { color: folder.color }]}>Open Archive</Text>
        <Ionicons name="chevron-forward" size={13} color={folder.color} style={{ marginLeft: 2 }} />
      </View>
    </TouchableOpacity>
  );

  const renderThrowItem = ({ item }) => (
    <View style={[styles.throwItem, { borderLeftColor: currentFolderConfig.color }]}>
      <View style={styles.itemHeader}>
        <View style={styles.titleContainer}>
          <Text style={styles.throwName}>{item.name || "Unnamed Throw"}</Text>
          <View style={styles.dateRow}>
            <Ionicons name="time-outline" size={13} color="#64748B" style={{ marginRight: 4 }} />
            <Text style={styles.throwDate}>
              {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Just now'}
            </Text>
          </View>
        </View>
        <TouchableOpacity 
          onPress={() => handleDelete(item)} 
          style={styles.deleteButton} 
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="trash-outline" size={18} color="#F87171" />
        </TouchableOpacity>
      </View>

      {item.mediaURL && (
        <View style={[styles.mediaContainer, { borderColor: currentFolderConfig.border }]}>
          {item.mimeType && item.mimeType.startsWith('video') ? (
            <VideoItem uri={item.mediaURL} style={styles.media} />
          ) : (
            <Image source={{ uri: item.mediaURL }} style={styles.media} resizeMode="contain" />
          )}
        </View>
      )}

      {item.analysis ? (
        <View style={[styles.analysisContainer, { borderColor: currentFolderConfig.border }]}>
          <View style={styles.analysisHeaderRow}>
            <Ionicons name="analytics" size={16} color={currentFolderConfig.color} style={{ marginRight: 6 }} />
            <Text style={[styles.analysisHeaderTitle, { color: currentFolderConfig.color }]}>Coaching Feedback</Text>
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
            <Ionicons name="arrow-back" size={24} color={currentFolderConfig.color} />
            <Text style={styles.headerTitle}>{selectedFolder} Archive</Text>
          </TouchableOpacity>
          <View style={[styles.headerFolderBadge, { backgroundColor: currentFolderConfig.accentBg, borderColor: currentFolderConfig.color }]}>
            <Text style={[styles.headerFolderBadgeText, { color: currentFolderConfig.color }]}>{folderData.length} LOGS</Text>
          </View>
        </View>

        {loading ? (
          <ActivityIndicator size="large" color={currentFolderConfig.color} style={{ marginTop: 40 }} />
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
        <View style={styles.subtitleRow}>
          <View style={styles.kickerDot} />
          <Text style={styles.screenSubtitle}>EVENT DISCIPLINES</Text>
        </View>
        <Text style={styles.screenTitle}>Throw Archives</Text>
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
  subtitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  kickerDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#00F2FE',
    marginRight: 6,
  },
  screenSubtitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#00F2FE',
    letterSpacing: 1.5,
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
    paddingVertical: 20,
    paddingHorizontal: 12,
    borderRadius: 20,
    alignItems: 'center',
    marginBottom: 16,
    elevation: 4,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    borderWidth: 1.2,
    overflow: 'hidden',
  },
  folderCardTopBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
  },
  folderIconContainer: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: 'rgba(8, 11, 17, 0.9)',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 6,
    marginBottom: 12,
    borderWidth: 1.8,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  folderImage: {
    width: '100%',
    height: '100%',
  },
  folderName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#F8FAFC',
    textAlign: 'center',
    marginBottom: 6,
  },
  disciplineTag: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 3,
    paddingHorizontal: 8,
    marginBottom: 10,
  },
  disciplineTagText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  openRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  openRowText: {
    fontSize: 11,
    fontWeight: '700',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    paddingTop: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0F172A',
    elevation: 8,
    shadowColor: '#00F2FE',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.22)',
    marginBottom: 16,
  },
  backButton: { flexDirection: 'row', alignItems: 'center' },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#F8FAFC',
    marginLeft: 12,
    letterSpacing: 0.3,
  },
  headerFolderBadge: {
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  headerFolderBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  listContent: { paddingHorizontal: 16, paddingBottom: 24 },
  throwItem: {
    backgroundColor: '#0F172A',
    padding: 18,
    borderRadius: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.2)',
    borderLeftWidth: 5,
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
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  throwDate: { 
    fontSize: 12, 
    color: '#64748B',
    fontWeight: '500',
  },
  deleteButton: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  mediaContainer: {
    width: '100%',
    height: 240,
    backgroundColor: '#000',
    borderRadius: 14,
    marginBottom: 14,
    overflow: 'hidden',
    borderWidth: 1,
  },
  media: { width: '100%', height: '100%' },
  analysisContainer: {
    backgroundColor: 'rgba(8, 11, 17, 0.75)',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
  },
  analysisHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  analysisHeaderTitle: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  throwAnalysis: {
    fontSize: 14,
    color: '#E2E8F0',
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

import React, { useEffect, useState } from 'react';
import { 
    View, 
    Text, 
    StyleSheet, 
    FlatList, 
    TouchableOpacity, 
    Modal, 
    TextInput, 
    Alert, 
    Image, 
    RefreshControl, 
    ActivityIndicator, 
    KeyboardAvoidingView, 
    Platform 
} from 'react-native';
import { useRouter } from 'expo-router';
import { listNotes, createNote, deleteNote, getNote, updateNote } from '@/src/services/api';
import Header from '@/src/components/Header'; // Assuming you have this component
import { NoteDetailsModal } from '@/src/components/NoteDetailsModal';
import * as Print from 'expo-print';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as MediaLibrary from 'expo-media-library';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { StatusBar } from 'expo-status-bar';

type Note = { _id: string; title?: string; description?: string; strokes?: any[]; dataUrl?: string; createdAt?: string };

// Loading Screen Component for Navigation
const NavigationLoadingScreen = () => {
  return (
    <Modal visible={true} transparent animationType="fade">
      <View style={styles.navigationLoadingOverlay}>
        <View style={styles.navigationLoadingContent}>
          <View style={styles.navigationIconContainer}>
            <Ionicons name="brush-outline" size={50} color="#007AFF" />
          </View>
          <ActivityIndicator size="large" color="#007AFF" style={styles.navigationSpinner} />
          <Text style={styles.navigationLoadingText}>Opening Canvas...</Text>
          <Text style={styles.navigationSubText}>Preparing your drawing space</Text>
        </View>
      </View>
    </Modal>
  );
};

export default function Index() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(false);
  const [navigationLoading, setNavigationLoading] = useState(false); // New state for navigation loading
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [creatingTitle, setCreatingTitle] = useState('');
  const [creatingDescription, setCreatingDescription] = useState('');
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [selectedDeleteId, setSelectedDeleteId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [selectedNote, setSelectedNote] = useState<any | null>(null);
  const [detailsVisible, setDetailsVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [noteForDetails, setNoteForDetails] = useState<any | null>(null);
  const router = useRouter();

  async function load() {
    setLoading(true);
    try {
      const data = await listNotes();
      setNotes(data);
    } catch (e) {
      console.warn(e);
      Alert.alert('Could not load notes');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const openCreateModal = () => {
    setCreatingTitle('');
    setCreatingDescription('');
    setCreateModalVisible(true);
  };

  const openCanvasScreen = async (id: string) => {
    setNavigationLoading(true);
    // Small delay to show the loading screen
    setTimeout(() => {
      router.push({ pathname: "/canvas/[id]", params: { id } });
      // Hide loading after navigation starts
      setTimeout(() => setNavigationLoading(false), 500);
    }, 300);
  };

  const createInitialNote = async () => {
    if (!creatingTitle.trim()) {
        return Alert.alert('Title Required', 'Please enter a title for your note.');
    }
    try {
      const note = await createNote(creatingTitle.trim(), creatingDescription.trim());
      setCreateModalVisible(false);
      await load(); // Refresh the list
      openCanvasScreen(note._id); // Navigate to the new canvas
    } catch (e) {
      console.warn(e);
      Alert.alert('Error', 'Failed to create the note.');
    }
  };

  const openDeleteModal = (id: string) => {
    setSelectedDeleteId(id);
    setDeleteModalVisible(true);
  };

  const confirmDelete = async () => {
    if (!selectedDeleteId) return;
    setDeleteLoading(true);
    try {
      await deleteNote(selectedDeleteId);
      await load(); // Refresh the list
    } catch (e) {
      console.warn(e);
      Alert.alert('Error', 'Failed to delete the note.');
    } finally {
      setDeleteModalVisible(false);
      setSelectedDeleteId(null);
      setDeleteLoading(false);
    }
  };

  const saveEditedDetails = async () => {
    if (!selectedDeleteId && !selectedNote) {
      // find selected id from edit modal context
    }
    const idToSave = selectedNote?._id || selectedDeleteId;
    if (!idToSave) return;
    try {
      setIsSaving(true);
      await updateNote(idToSave, { title: editTitle, description: editDescription });
      setEditModalVisible(false);
      await load();
    } catch (e) {
      console.warn(e);
      Alert.alert('Error', 'Failed to update note details.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <Header 
        title="DigiNote" 
        // Assuming your Header component accepts a leftComponent prop
        leftComponent={
          <TouchableOpacity style={{ paddingLeft: 6 }}>
            <Image source={require('@/assets/images/digiNote.png')} style={{ width: 44, height: 44, resizeMode: 'contain' }} />
          </TouchableOpacity>
        }
      />
      <FlatList
        data={notes}
        keyExtractor={(i) => i._id}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} />}
        contentContainerStyle={{ paddingBottom: 100, paddingTop: 12 }} // Apply padding here instead
        renderItem={({ item }) => (
          <TouchableOpacity 
            style={styles.card} 
            onPress={() => openCanvasScreen(item._id)}
            disabled={navigationLoading} // Disable card interaction during navigation
          >
            <View style={styles.cardLeft}>
              {item.dataUrl ? (
                <Image source={{ uri: item.dataUrl }} style={styles.thumb} />
              ) : (
                <View style={styles.thumb}>
                  <Text style={{ color: '#666' }}>{item.strokes && item.strokes.length ? 'Scribble' : 'Empty'}</Text>
                </View>
              )}
            </View>
            <View style={styles.cardBody}>
              <Text style={styles.cardTitle} numberOfLines={1}>{item.title || 'Untitled'}</Text>
              <Text style={styles.cardMeta}>{item.createdAt ? new Date(item.createdAt).toLocaleString() : ''}</Text>
            </View>
            <TouchableOpacity 
              onPress={async () => {
                // Open per-card menu and store selected note
                setSelectedNote(item);
                setMenuVisible(true);
              }} 
              style={styles.cardMenu}
              disabled={navigationLoading} // Disable menu during navigation
            >
              <Ionicons name="ellipsis-vertical" size={20} color="#333" />
            </TouchableOpacity>
          </TouchableOpacity>
        )}
      />

      {/* Navigation Loading Screen */}
      {navigationLoading && <NavigationLoadingScreen />}

      {/* Per-card Dropdown Menu Modal */}
      <Modal
        visible={menuVisible && !navigationLoading} // Hide menu during navigation
        transparent
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}
      >
        <TouchableOpacity style={styles.menuOverlay} activeOpacity={1} onPress={() => setMenuVisible(false)}>
          <View style={styles.menuContainerCard}>
            <TouchableOpacity style={styles.menuItem} onPress={async () => {
              // Info
              if (!selectedNote) return;
              setMenuVisible(false);
              try {
                const n = await getNote(selectedNote._id);
                setNoteForDetails(n);
                setDetailsVisible(true);
              } catch (e) {
                Alert.alert('Error', 'Failed to load details');
              }
            }}>
              <Ionicons name="information-circle-outline" size={20} color="#333" />
              <Text style={styles.menuText}>Info</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem} onPress={() => {
              if (!selectedNote) return;
              setMenuVisible(false);
              setEditTitle(selectedNote.title || '');
              setEditDescription(selectedNote.description || '');
              setEditModalVisible(true);
            }}>
              <Ionicons name="create-outline" size={20} color="#333" />
              <Text style={styles.menuText}>Edit Details</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem} onPress={() => {
              if (!selectedNote) return;
              // Ask user to confirm download
              Alert.alert(
                'Download PDF',
                `Do you want to download "${selectedNote.title || 'note'}" as a PDF?`,
                [
                  { text: 'No', style: 'cancel' },
                  { text: 'Yes', onPress: async () => {
                    setMenuVisible(false);
                    try {
                      const n = await getNote(selectedNote._1d || selectedNote._id);
                      const image = n.dataUrl;
                      let html = '';
                      if (image) {
                        html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1" /></head><body style="margin:0;padding:0;background:#fff;">` +
                          `<img src="${image}" style="width:100%;height:auto;display:block;"/>` +
                          `</body></html>`;
                      } else if (n.strokes && n.strokes.length) {
                        const width = (n.size && n.size.width) || 800;
                        const height = (n.size && n.size.height) || 400;
                        const pathElements = (n.strokes || []).map((stroke: any) => {
                          const pts = stroke.points || [];
                          if (!pts.length) return '';
                          const d = pts.map((p: any, i: number) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                          const color = stroke.color || '#000';
                          const widthAttr = stroke.width || 3;
                          return `<path d="${d}" stroke="${color}" stroke-width="${widthAttr}" fill="none" stroke-linecap="round" stroke-linejoin="round" />`;
                        }).join('\n');
                        const svg = `<svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">` +
                          `<rect x="0" y="0" width="${width}" height="${height}" fill="#fff7d6" />` +
                          pathElements +
                          `</svg>`;
                        html = `<!doctype html><html><head><meta charset="utf-8"></head><body style="margin:0;padding:0;">${svg}</body></html>`;
                      } else {
                        return Alert.alert('No preview', 'This note has no preview image to export. Open it and save first.');
                      }

                        const { uri } = await Print.printToFileAsync({ html });
                        if (!uri) return Alert.alert('Export failed', 'Could not generate PDF.');

                        const filename = `${(n.title || 'diginote').replace(/[^a-z0-9_-]/gi, '_')}.pdf`;
                        let savedPath = '';

                        if (Platform.OS === 'android' && FileSystem.StorageAccessFramework) {
                          try {
                            // Hint SAF to open the Downloads directory when possible
                            const initialDownloadsUri = 'content://com.android.externalstorage.documents/document/primary:Download';
                            const permission = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync(initialDownloadsUri);
                            if (permission.granted && permission.directoryUri) {
                              const baseUri = permission.directoryUri;
                              const b64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
                              const newUri = await FileSystem.StorageAccessFramework.createFileAsync(baseUri, filename, 'application/pdf');
                              await FileSystem.writeAsStringAsync(newUri, b64, { encoding: FileSystem.EncodingType.Base64 });
                              savedPath = newUri;
                            }
                          } catch (e) {
                            // fallthrough to fallback
                          }
                        }

                        if (!savedPath) {
                          // fallback: copy to app document directory and try media library
                          const dest = FileSystem.documentDirectory + filename;
                          try { await FileSystem.copyAsync({ from: uri, to: dest }); } catch (e) { /* ignore */ }
                          savedPath = dest;

                          try {
                            const { status } = await MediaLibrary.requestPermissionsAsync();
                            if (status === 'granted') {
                              const asset = await MediaLibrary.createAssetAsync(savedPath);
                              const albumName = 'digiNote';
                              let album = await MediaLibrary.getAlbumAsync(albumName);
                              if (!album) album = await MediaLibrary.createAlbumAsync(albumName, asset, false);
                              else await MediaLibrary.addAssetsToAlbumAsync([asset], album, false);
                            }
                          } catch (e) { /* ignore */ }
                        }

                        Alert.alert('Saved', `PDF saved: ${savedPath}`, [
                          { text: 'Open', onPress: () => Sharing.shareAsync(savedPath) },
                          { text: 'OK' }
                        ]);
                    } catch (e) {
                      console.warn(e);
                      Alert.alert('Error', 'Failed to export PDF.');
                    }
                  } }
                ]
              );
            }}>
              <Ionicons name="download-outline" size={20} color="#333" />
              <Text style={styles.menuText}>Download</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem} onPress={() => {
              // Delete - reuse existing delete modal
              if (!selectedNote) return;
              setMenuVisible(false);
              setSelectedDeleteId(selectedNote._id);
              setDeleteModalVisible(true);
            }}>
              <Ionicons name="trash" size={20} color="#d9534f" />
              <Text style={[styles.menuText, { color: '#d9534f' }]}>Delete</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* --- Upgraded Create Note Modal --- */}
      <Modal visible={createModalVisible} animationType="fade" transparent>
        <StatusBar style="light" />
        
        {/* Add this wrapper View */}
        <View style={StyleSheet.absoluteFill}> 
          <BlurView intensity={95} tint="dark" style={StyleSheet.absoluteFill}>
            <KeyboardAvoidingView
              behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
              style={styles.keyboardAvoidingContainer}
            >
              <View style={styles.modalContent}>
                    <Text style={styles.modalTitle}>Create Note</Text>
                    <TextInput
                      placeholder="Title"
                      value={creatingTitle}
                      onChangeText={setCreatingTitle}
                      style={styles.input}
                      placeholderTextColor="#888"
                    />
                    <TextInput
                      placeholder="Description (optional)"
                      value={creatingDescription}
                      onChangeText={setCreatingDescription}
                      style={[styles.input, styles.descriptionInput]}
                      placeholderTextColor="#888"
                      multiline
                    />
                    <View style={styles.buttonContainer}>
                      <TouchableOpacity onPress={() => setCreateModalVisible(false)} style={[styles.button, styles.cancelButton]}>
                        <Text style={styles.buttonText}>Cancel</Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={createInitialNote} style={[styles.button, styles.saveButton]}>
                        <Text style={[styles.buttonText, styles.saveButtonText]}>Create & Edit</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
            </KeyboardAvoidingView>
          </BlurView>
        </View>
      </Modal>

      {/* --- Delete Confirmation Modal --- */}
            <Modal visible={deleteModalVisible} animationType="fade" transparent>
              <StatusBar style="light" />
              <View style={styles.deleteModalOverlay}>
                <View style={styles.deleteModalContent}>
                  <Text style={styles.deleteModalTitle}>Delete Note</Text>
                  <Text style={styles.deleteModalText}>Are you sure you want to delete this note permanently?</Text>
                  <View style={styles.deleteModalActions}>
                    <TouchableOpacity disabled={deleteLoading} onPress={() => setDeleteModalVisible(false)} style={[styles.button, styles.cancelButton]}>
                      <Text style={styles.buttonText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity disabled={deleteLoading} onPress={confirmDelete} style={[styles.button, styles.deleteButton]}>
                      {deleteLoading ? (
                        <ActivityIndicator size="small" color="#fff" />
                      ) : (
                        <Text style={[styles.buttonText, { color: '#fff' }]}>Delete</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </Modal>

            {/* --- Edit Details Modal (reused per-card) --- */}
            <Modal visible={editModalVisible} animationType="fade" transparent>
              <View style={styles.deleteModalOverlay}>
                <View style={styles.deleteModalContent}>
                  <Text style={styles.modalTitle}>Edit Details</Text>
                  <TextInput
                    placeholder="Title"
                    value={editTitle}
                    onChangeText={setEditTitle}
                    style={styles.input}
                  />
                  <TextInput
                    placeholder="Description"
                    value={editDescription}
                    onChangeText={setEditDescription}
                    style={[styles.input, styles.descriptionInput]}
                    multiline
                  />
                  <View style={styles.deleteModalActions}>
                    <TouchableOpacity onPress={() => setEditModalVisible(false)} style={[styles.button, styles.cancelButton]}>
                      <Text style={styles.buttonText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={saveEditedDetails} style={[styles.button, styles.saveButton]}>
                      <Text style={[styles.buttonText, styles.saveButtonText]}>Save</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </Modal>

            {/* --- Note Details Modal (read-only) --- */}
            {noteForDetails && (
              <NoteDetailsModal visible={detailsVisible} onClose={() => setDetailsVisible(false)} note={noteForDetails} />
            )}

            {/* --- Floating Action Button to Create Note --- */}
            <TouchableOpacity 
              style={[styles.fab, navigationLoading && styles.fabDisabled]} 
              onPress={openCreateModal} 
              accessibilityLabel="Create new note"
              disabled={navigationLoading}
            >
              <Ionicons name="add" size={32} color="#fff" />
            </TouchableOpacity>
          </View>
        );
      }

const styles = StyleSheet.create({
  // FIXED: Removed padding from the main container to allow modal to go edge-to-edge
  container: { flex: 1, backgroundColor: '#f4f4f8' }, 
  card: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    padding: 10, 
    backgroundColor: '#fff', 
    borderRadius: 12, 
    marginHorizontal: 16,
    marginVertical: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  cardLeft: {},
  thumb: { 
    width: 100, 
    height: 70, 
    backgroundColor: '#e9ecef', 
    borderRadius: 8, 
    alignItems: 'center', 
    justifyContent: 'center' 
  },
  cardBody: { flex: 1, paddingHorizontal: 12 },
  cardTitle: { fontWeight: '600', fontSize: 16, color: '#333' },
  cardMeta: { color: '#666', marginTop: 4, fontSize: 12 },
  cardDel: { 
    backgroundColor: '#d9534f', 
    padding: 10, 
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center'
  },
  fab: {
    position: 'absolute',
    right: 24,
    bottom: 32,
    backgroundColor: '#007AFF',
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  fabDisabled: {
    opacity: 0.6,
  },
  // Navigation Loading Screen Styles
  navigationLoadingOverlay: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  navigationLoadingContent: {
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  navigationIconContainer: {
    marginBottom: 20,
    padding: 15,
    backgroundColor: '#f8f9fa',
    borderRadius: 40,
    borderWidth: 2,
    borderColor: '#e9ecef',
  },
  navigationSpinner: {
    marginVertical: 15,
  },
  navigationLoadingText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 6,
    textAlign: 'center',
  },
  navigationSubText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
  // Modal Styles
  keyboardAvoidingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 20,
    color: '#111',
  },
  input: {
    borderWidth: 1,
    borderColor: '#E0E0E0',
    backgroundColor: '#F8F8F8',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 8,
    fontSize: 16,
    marginBottom: 12,
    color: '#333',
  },
  descriptionInput: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 10,
    gap: 12,
  },
  button: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  cancelButton: {
    backgroundColor: '#EFEFEF',
  },
  saveButton: {
    backgroundColor: '#007AFF',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  saveButtonText: {
    color: '#FFFFFF',
  },
  // Delete Modal Styles
  deleteModalOverlay: {
    flex: 1, 
    backgroundColor: 'rgba(0,0,0,0.6)', 
    justifyContent: 'center', 
    alignItems: 'center',
    padding: 20,
  },
  deleteModalContent: {
    width: '100%', 
    backgroundColor: '#fff', 
    padding: 20, 
    borderRadius: 12
  },
  deleteModalTitle: { 
    fontSize: 20, 
    fontWeight: '700',
    marginBottom: 10,
  },
  deleteModalText: {
    fontSize: 16,
    color: '#333',
    marginBottom: 20,
    lineHeight: 22,
  },
  deleteModalActions: { 
    flexDirection: 'row', 
    justifyContent: 'flex-end',
    gap: 12,
  },
  deleteButton: {
    backgroundColor: '#d9534f',
  }
  ,
  // Per-card menu styles
  menuOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuContainerCard: {
    width: 260,
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingVertical: 6,
    // shadow
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 6,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  menuText: {
    marginLeft: 12,
    fontSize: 16,
    color: '#333'
  },
  cardMenu: {
    padding: 10,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center'
  }
});
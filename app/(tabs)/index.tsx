import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import * as FileSystem from 'expo-file-system';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Dimensions, Image, Modal, StyleSheet, View, ScrollView } from 'react-native';
import MapView, { Callout, Marker } from 'react-native-maps';
import { Button, FAB, Provider as PaperProvider, Surface, Text, TextInput } from 'react-native-paper';

interface MarkerData {
  id: string;
  coordinate: { latitude: number; longitude: number };
  description: string;
  photoUri?: string;
}

const { width, height } = Dimensions.get('window');

export default function UrbanExplorer() {
  const [location, setLocation] = useState<Location.LocationObjectCoords | null>(null);
  const [markers, setMarkers] = useState<MarkerData[]>([]);
  const [modalVisible, setModalVisible] = useState(false);
  const [description, setDescription] = useState('');
  const [capturedPhoto, setCapturedPhoto] = useState<string | null>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);

  useEffect(() => {
    (async () => {
      const { status: locStatus } = await Location.requestForegroundPermissionsAsync();
      if (locStatus === 'granted') {
        const currentLoc = await Location.getCurrentPositionAsync({});
        setLocation(currentLoc.coords);
      }
      await requestPermission();
    })();
  }, [requestPermission]);

  const handleTakePicture = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync();
        
        const directory = (FileSystem as any).documentDirectory;

        if (photo?.uri && directory) {
          const fileName = photo.uri.split('/').pop();
          const newPath = `${directory}${fileName}`;

          await FileSystem.moveAsync({
            from: photo.uri,
            to: newPath,
          });

          setCapturedPhoto(newPath);
          Alert.alert("Sucesso", "Foto salva!");
        }
      } catch (error) {
        Alert.alert("Erro", "Não foi possível tirar a foto");
      }
    }
  };

  const saveDiscovery = () => {
    if (!description.trim()) {
      Alert.alert("Erro", "Digite uma descrição.");
      return;
    }

    const newMarker: MarkerData = {
      id: Date.now().toString(),
      coordinate: {
        latitude: location?.latitude ?? -23.5505,
        longitude: location?.longitude ?? -46.6333,
      },
      description: description,
      photoUri: capturedPhoto || undefined,
    };

    setMarkers((prev) => [...prev, newMarker]);
    setModalVisible(false);
    setDescription('');
    setCapturedPhoto(null);
  };

  return (
    <PaperProvider>
      <View style={styles.container}>
        <MapView
          style={styles.map}
          initialRegion={{
            latitude: -23.5505,
            longitude: -46.6333,
            latitudeDelta: 0.01,
            longitudeDelta: 0.01,
          }}
          showsUserLocation
        >
          {markers.map((marker) => (
            <Marker key={marker.id} coordinate={marker.coordinate}>
              <Callout tooltip>
                <Surface style={styles.callout}>
                  {marker.photoUri && (
                    <Image source={{ uri: marker.photoUri }} style={styles.calloutImage} />
                  )}
                  <Text variant="labelLarge">{marker.description}</Text>
                </Surface>
              </Callout>
            </Marker>
          ))}
        </MapView>

        <FAB icon="plus" label="Explorar" style={styles.fab} onPress={() => setModalVisible(true)} color="#000" />

        <Modal visible={modalVisible} animationType="slide">
          <ScrollView contentContainerStyle={styles.modalContent}>
            <Text style={styles.title}>Nova Descoberta 🧭</Text>

            <View style={styles.cameraPreview}>
              {permission?.granted ? (
                capturedPhoto ? (
                  <Image source={{ uri: capturedPhoto }} style={styles.camera} />
                ) : (
                  <CameraView style={styles.camera} ref={cameraRef} />
                )
              ) : (
                <Text>Sem acesso à câmera</Text>
              )}
            </View>

            <Button 
              mode="contained" 
              onPress={capturedPhoto ? () => setCapturedPhoto(null) : handleTakePicture} 
              style={styles.actionBtn} 
              buttonColor={capturedPhoto ? "#FF5252" : "#000"}
            >
              {capturedPhoto ? "Remover Foto" : "Tirar Foto"}
            </Button>

            <TextInput
              label="Descrição"
              value={description}
              onChangeText={setDescription}
              mode="outlined"
              style={styles.input}
              activeOutlineColor="#A2FF00"
            />

            <Button mode="contained" onPress={saveDiscovery} buttonColor="#A2FF00" textColor="#000" style={styles.saveBtn}>
              Confirmar
            </Button>

            <Button onPress={() => { setModalVisible(false); setCapturedPhoto(null); }} textColor="#666">
              Cancelar
            </Button>
          </ScrollView>
        </Modal>
      </View>
    </PaperProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { width: width, height: height },
  fab: { position: 'absolute', margin: 20, right: 0, bottom: 20, backgroundColor: '#A2FF00' },
  modalContent: { padding: 24, backgroundColor: '#FFF', flexGrow: 1, justifyContent: 'center' },
  cameraPreview: { height: 300, backgroundColor: '#F0F0F0', marginBottom: 15, borderRadius: 20, overflow: 'hidden', justifyContent: 'center', alignItems: 'center' },
  camera: { flex: 1, width: '100%' },
  input: { marginBottom: 15 },
  title: { textAlign: 'center', fontSize: 24, fontWeight: 'bold', marginBottom: 15 },
  actionBtn: { marginBottom: 10 },
  saveBtn: { paddingVertical: 5, borderRadius: 10 },
  callout: { padding: 10, borderRadius: 10, backgroundColor: '#FFF', width: 150, alignItems: 'center' },
  calloutImage: { width: 130, height: 80, borderRadius: 5, marginBottom: 5 },
  calloutTitle: { fontWeight: 'bold', fontSize: 12, textAlign: 'center' }
});
import type { LocationPoint } from '@/api/types';
import * as Location from 'expo-location';
import { useEffect, useState } from 'react';
import {
      ActivityIndicator,
      Alert,
      Modal,
      Pressable,
      SafeAreaView,
      StyleSheet,
      Text,
      TextInput,
      View,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE, type MapPressEvent } from 'react-native-maps';

const DEFAULT_COORDS = { latitude: 52.4064, longitude: 16.9252 }; // Poznań center

interface Props {
  visible: boolean;
  title?: string;
  initialLocation?: LocationPoint | null;
  onClose: () => void;
  onConfirm: (location: LocationPoint) => void;
}

export function LocationPickerModal({
  visible,
  title = 'Select Performance Location',
  initialLocation,
  onClose,
  onConfirm,
}: Props) {
  const [coords, setCoords] = useState(
    initialLocation
      ? { latitude: initialLocation.latitude, longitude: initialLocation.longitude }
      : DEFAULT_COORDS
  );
  const [label, setLabel] = useState(initialLocation?.label ?? '');
  const [locating, setLocating] = useState(false);

  useEffect(() => {
    if (visible) {
      setCoords(
        initialLocation
          ? { latitude: initialLocation.latitude, longitude: initialLocation.longitude }
          : DEFAULT_COORDS
      );
      setLabel(initialLocation?.label ?? '');
    }
  }, [visible, initialLocation]);

  const handleMapPress = (event: MapPressEvent) => {
    setCoords(event.nativeEvent.coordinate);
  };

  const handleUseCurrentLocation = async () => {
    try {
      setLocating(true);
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Location Permission Denied',
          'Grant foreground location permission to use your current position, or tap directly on the map.'
        );
        return;
      }

      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setCoords({
        latitude: current.coords.latitude,
        longitude: current.coords.longitude,
      });
    } catch {
      Alert.alert(
        'Location Unavailable',
        'Could not obtain your current device location. You can still pick a point on the map.'
      );
    } finally {
      setLocating(false);
    }
  };

  const handleConfirm = () => {
    const trimmedLabel = label.trim();
    const payload: LocationPoint = {
      latitude: Number(coords.latitude.toFixed(6)),
      longitude: Number(coords.longitude.toFixed(6)),
      ...(trimmedLabel ? { label: trimmedLabel } : {}),
    };
    onConfirm(payload);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>{title}</Text>
          <Pressable onPress={onClose}>
            <Text style={styles.closeText}>Cancel</Text>
          </Pressable>
        </View>

        <Text style={styles.hint}>Tap anywhere on the map or use your current GPS position.</Text>

        <View style={styles.mapWrapper}>
          <MapView
            style={StyleSheet.absoluteFill}
            provider={PROVIDER_GOOGLE}
            region={{
              latitude: coords.latitude,
              longitude: coords.longitude,
              latitudeDelta: 0.015,
              longitudeDelta: 0.015,
            }}
            onPress={handleMapPress}
          >
            <Marker coordinate={coords} />
          </MapView>
        </View>

        <View style={styles.controls}>
          <Text style={styles.coordsText}>
            Selected: {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}
          </Text>

          <Pressable
            style={styles.gpsButton}
            onPress={handleUseCurrentLocation}
            disabled={locating}
          >
            {locating ? (
              <ActivityIndicator size="small" color="#111827" />
            ) : (
              <Text style={styles.gpsButtonText}>Use Current Device Location</Text>
            )}
          </Pressable>

          <TextInput
            style={styles.input}
            placeholder="Location label (optional, e.g. Stary Rynek)"
            value={label}
            onChangeText={setLabel}
            maxLength={140}
          />

          <Pressable style={styles.confirmButton} onPress={handleConfirm}>
            <Text style={styles.confirmButtonText}>Confirm Location</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: '#e5e7eb',
  },
  title: { fontSize: 17, fontWeight: '700' },
  closeText: { fontSize: 15, color: '#dc2626', fontWeight: '600' },
  hint: { fontSize: 13, color: '#4b5563', paddingHorizontal: 16, paddingVertical: 8 },
  mapWrapper: { flex: 1 },
  controls: { padding: 16, borderTopWidth: 1, borderColor: '#e5e7eb', backgroundColor: '#fff' },
  coordsText: { fontSize: 12, color: '#6b7280', marginBottom: 10, fontFamily: 'monospace' },
  gpsButton: {
    borderWidth: 1,
    borderColor: '#111827',
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: 'center',
    marginBottom: 10,
  },
  gpsButtonText: { fontSize: 14, fontWeight: '600', color: '#111827' },
  input: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    marginBottom: 12,
  },
  confirmButton: {
    backgroundColor: '#111827',
    borderRadius: 10,
    paddingVertical: 13,
    alignItems: 'center',
  },
  confirmButtonText: { color: '#fff', fontSize: 15, fontWeight: '600' },
});

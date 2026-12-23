import { Ionicons } from '@expo/vector-icons';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';

interface Props {
  reason: 'denied' | 'unavailable';
  canAskAgain?: boolean;
  onRetry: () => void;
}

export function LocationPermissionFallback({ reason, canAskAgain = true, onRetry }: Props) {
  const isDenied = reason === 'denied';

  return (
    <View style={styles.container}>
      <View style={styles.iconWrap}>
        <Ionicons
          name={isDenied ? 'location-outline' : 'navigate-circle-outline'}
          size={40}
          color="#b91c1c"
        />
      </View>

      <Text style={styles.title}>
        {isDenied ? 'Location Access Needed' : 'Location Unavailable'}
      </Text>

      <Text style={styles.description}>
        {isDenied
          ? 'Baul needs foreground location access to find active street musicians within 10 km of your current position. Nearby results are hidden until location access is granted.'
          : 'Your current device position could not be determined. Make sure GPS/Location Services are turned on and try again.'}
      </Text>

      {canAskAgain && (
        <Pressable style={styles.primaryBtn} onPress={onRetry}>
          <Text style={styles.primaryBtnText}>
            {isDenied ? 'Grant Location Permission' : 'Retry Location'}
          </Text>
        </Pressable>
      )}

      <Pressable style={styles.secondaryBtn} onPress={() => Linking.openSettings()}>
        <Text style={styles.secondaryBtnText}>Open Device Settings</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 28,
    backgroundColor: '#fff',
  },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#fee2e2',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: { fontSize: 20, fontWeight: '700', color: '#111827', marginBottom: 10 },
  description: {
    fontSize: 14,
    color: '#4b5563',
    textAlign: 'center',
    lineHeight: 21,
    marginBottom: 24,
  },
  primaryBtn: {
    backgroundColor: '#111827',
    paddingVertical: 13,
    paddingHorizontal: 24,
    borderRadius: 10,
    width: '100%',
    alignItems: 'center',
    marginBottom: 10,
  },
  primaryBtnText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  secondaryBtn: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    paddingVertical: 13,
    paddingHorizontal: 24,
    borderRadius: 10,
    width: '100%',
    alignItems: 'center',
  },
  secondaryBtnText: { color: '#111827', fontSize: 15, fontWeight: '600' },
});

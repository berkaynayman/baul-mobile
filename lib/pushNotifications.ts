import { baulApi } from '@/api/baulApi';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Crypto from 'expo-crypto';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const INSTALLATION_ID_KEY = 'baul_push_installation_id_v1';

export type PushSyncResult =
  | { status: 'registered'; installationId: string; token: string }
  | { status: 'skipped'; reason: string }
  | { status: 'error'; reason: string };

export async function getOrCreateInstallationId(): Promise<string> {
  const existing = await AsyncStorage.getItem(INSTALLATION_ID_KEY);
  if (existing) return existing;

  const created = Crypto.randomUUID().toLowerCase();
  await AsyncStorage.setItem(INSTALLATION_ID_KEY, created);
  return created;
}

export async function registerAndroidPushForCurrentUser(): Promise<PushSyncResult> {
  if (Platform.OS !== 'android') {
    return {
      status: 'skipped',
      reason: 'Native Expo push registration is enabled on Android only.',
    };
  }

  if (!Device.isDevice) {
    return {
      status: 'skipped',
      reason: 'Push notifications require a physical Android device.',
    };
  }

  try {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'Baul Updates',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
    });

    const existingPerm = await Notifications.getPermissionsAsync();
    let finalStatus = existingPerm.status;

    if (finalStatus !== 'granted') {
      const requested = await Notifications.requestPermissionsAsync();
      finalStatus = requested.status;
    }

    if (finalStatus !== 'granted') {
      return {
        status: 'skipped',
        reason: 'Android notification permission was denied.',
      };
    }

    const projectId =
      Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;

    const tokenResponse = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );
    const expoPushToken = tokenResponse.data;
    const installationId = await getOrCreateInstallationId();

    await baulApi.registerAndroidPush(installationId, {
      channel: 'expo',
      platform: 'android',
      expoPushToken,
    });

    return { status: 'registered', installationId, token: expoPushToken };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to register push token.';
    return { status: 'error', reason: message };
  }
}

export async function disableAndroidPushForCurrentUser(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    const installationId = await AsyncStorage.getItem(INSTALLATION_ID_KEY);
    if (installationId) {
      await baulApi.disableAndroidPush(installationId);
    }
  } catch {
    // Do not block sign-out if backend cleanup fails
  }
}

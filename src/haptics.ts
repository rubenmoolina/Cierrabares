// Vibración suave al pulsar. En web no hace nada.
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

export function tap(): void {
  if (Platform.OS !== 'web') void Haptics.selectionAsync().catch(() => {});
}

export function success(): void {
  if (Platform.OS !== 'web') void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}

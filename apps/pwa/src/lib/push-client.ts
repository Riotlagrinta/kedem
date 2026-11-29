import type { LocalReminderPrefs } from './db';
import type { PrayerScheduleSlot } from './push-scheduler';

export type PushSupportStatus =
  | 'supported'
  | 'needs_install_ios'
  | 'unsupported_ios_version'
  | 'unsupported_browser'
  | 'permission_denied';

export interface PushCapabilityReport {
  isIOS: boolean;
  iosMajorMinor: number | null;
  isStandalone: boolean;
  status: PushSupportStatus;
}

/** Parse la version iOS depuis le User-Agent (ex: "OS 16_4" -> 16.4). */
export function parseIOSVersion(userAgent: string): number | null {
  const match = userAgent.match(/OS (\d+)[._](\d+)/i);
  if (!match) return null;
  return parseFloat(`${match[1]}.${match[2]}`);
}

export function isIOSUserAgent(userAgent: string): boolean {
  return /iPhone|iPad|iPod/i.test(userAgent);
}

/**
 * Évalue la compatibilité Web Push selon les règles iOS 16.4+ et mode standalone.
 */
export function detectPushCapability(params: {
  userAgent: string;
  isStandalone: boolean;
  hasNotificationApi: boolean;
  hasPushManager: boolean;
  permission?: NotificationPermission;
}): PushCapabilityReport {
  const isIOS = isIOSUserAgent(params.userAgent);
  const iosMajorMinor = isIOS ? parseIOSVersion(params.userAgent) : null;

  if (isIOS && iosMajorMinor !== null && iosMajorMinor < 16.4) {
    return {
      isIOS,
      iosMajorMinor,
      isStandalone: params.isStandalone,
      status: 'unsupported_ios_version',
    };
  }

  if (isIOS && !params.isStandalone) {
    return {
      isIOS,
      iosMajorMinor,
      isStandalone: false,
      status: 'needs_install_ios',
    };
  }

  if (!params.hasNotificationApi || !params.hasPushManager) {
    return {
      isIOS,
      iosMajorMinor,
      isStandalone: params.isStandalone,
      status: 'unsupported_browser',
    };
  }

  if (params.permission === 'denied') {
    return {
      isIOS,
      iosMajorMinor,
      isStandalone: params.isStandalone,
      status: 'permission_denied',
    };
  }

  return {
    isIOS,
    iosMajorMinor,
    isStandalone: params.isStandalone,
    status: 'supported',
  };
}

export function getClientPushCapability(): PushCapabilityReport {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { isIOS: false, iosMajorMinor: null, isStandalone: false, status: 'unsupported_browser' };
  }

  const navWithStandalone = navigator as Navigator & { standalone?: boolean };
  const isStandalone =
    navWithStandalone.standalone === true ||
    window.matchMedia?.('(display-mode: standalone)').matches === true;

  return detectPushCapability({
    userAgent: navigator.userAgent,
    isStandalone,
    hasNotificationApi: 'Notification' in window,
    hasPushManager: 'PushManager' in window && 'serviceWorker' in navigator,
    permission: 'Notification' in window ? Notification.permission : undefined,
  });
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

/** Construit les créneaux de prière actifs à partir des préférences locales. */
export function buildPrayerSchedules(prefs: LocalReminderPrefs): PrayerScheduleSlot[] {
  const slots: PrayerScheduleSlot[] = [];
  if (prefs.prayerPresets.morning) slots.push({ key: 'morning', time: '06:00', label: 'Prière du matin' });
  if (prefs.prayerPresets.angelus12) slots.push({ key: 'angelus12', time: '12:00', label: 'Angélus de midi' });
  if (prefs.prayerPresets.angelus18) slots.push({ key: 'angelus18', time: '18:00', label: 'Angélus du soir' });
  if (prefs.prayerPresets.evening) slots.push({ key: 'evening', time: '21:00', label: 'Prière du soir' });
  if (prefs.customPrayerEnabled && /^\d{2}:\d{2}$/.test(prefs.customPrayerTime)) {
    slots.push({ key: 'custom', time: prefs.customPrayerTime, label: 'Rappel de prière' });
  }
  return slots;
}

/** Synchronise un abonnement Push déjà actif lorsque l'utilisateur modifie ses réglages. */
export async function syncPushPreferencesIfSubscribed(
  prefs: LocalReminderPrefs,
  subscriptionOverride?: PushSubscription,
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window) || !('serviceWorker' in navigator)) {
    return false;
  }
  if (Notification.permission !== 'granted') return false;

  const registration = await navigator.serviceWorker.ready;
  const subscription = subscriptionOverride ?? (await registration.pushManager.getSubscription());
  if (!subscription) return false;

  const json = subscription.toJSON();
  if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) return false;

  const res = await fetch('/api/push/subscribe', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      installId: prefs.installId,
      platform: isIOSUserAgent(navigator.userAgent) ? 'web_ios' : 'web_other',
      subscription: {
        endpoint: json.endpoint,
        keys: json.keys,
      },
      verseFrequency: prefs.verseFrequency,
      windowStart: prefs.windowStart,
      windowEnd: prefs.windowEnd,
      selectedThemes: prefs.selectedThemes,
      prayerSchedules: buildPrayerSchedules(prefs),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Lome',
    }),
  });
  return res.ok;
}

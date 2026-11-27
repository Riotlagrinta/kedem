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

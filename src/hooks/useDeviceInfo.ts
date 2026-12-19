import { useEffect, useState, useCallback, useRef } from 'react';
import type { DeviceInfo } from '../types';

interface NetworkInformation {
  effectiveType?: string;
  rtt?: number;
  downlink?: number;
  saveData?: boolean;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

interface BatteryManager {
  level: number;
  charging: boolean;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

type ExtendedNavigator = Navigator & {
  deviceMemory?: number;
  connection?: NetworkInformation;
  getBattery?: () => Promise<BatteryManager>;
};

export function useDeviceInfo() {
  const [info, setInfo] = useState<DeviceInfo>(() => {
    const nav = navigator as ExtendedNavigator;
    const ua = nav.userAgent.toLowerCase();
    return {
      deviceMemoryGb: typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null,
      cores: typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : null,
      screenWidth: window.screen.width,
      screenHeight: window.screen.height,
      dpr: Number((window.devicePixelRatio || 1).toFixed(2)),
      effectiveType: nav.connection?.effectiveType ?? null,
      rttMs: typeof nav.connection?.rtt === 'number' ? nav.connection.rtt : null,
      downlinkMbps: typeof nav.connection?.downlink === 'number' ? nav.connection.downlink : null,
      saveData: Boolean(nav.connection?.saveData),
      batteryLevel: null,
      batteryCharging: null,
      storageUsedMb: null,
      storageQuotaMb: null,
      isAndroid: /android/.test(ua),
      isMobile: /android|iphone|ipad|ipod|mobile/.test(ua) || window.innerWidth < 768,
      isOnline: navigator.onLine,
    };
  });

  const refreshStorage = useCallback(async () => {
    if (!navigator.storage?.estimate) return;
    try {
      const est = await navigator.storage.estimate();
      setInfo((prev) => ({
        ...prev,
        storageUsedMb: typeof est.usage === 'number' ? Math.round((est.usage / (1024 * 1024)) * 10) / 10 : null,
        storageQuotaMb: typeof est.quota === 'number' ? Math.round(est.quota / (1024 * 1024)) : null,
      }));
    } catch {
      // Storage API restricted
    }
  }, []);

  useEffect(() => {
    const nav = navigator as ExtendedNavigator;
    let batteryRef: BatteryManager | null = null;

    const updateNetwork = () => {
      setInfo((prev) => ({
        ...prev,
        effectiveType: nav.connection?.effectiveType ?? null,
        rttMs: typeof nav.connection?.rtt === 'number' ? nav.connection.rtt : null,
        downlinkMbps: typeof nav.connection?.downlink === 'number' ? nav.connection.downlink : null,
        saveData: Boolean(nav.connection?.saveData),
        isOnline: navigator.onLine,
      }));
    };

    const updateBattery = () => {
      if (!batteryRef) return;
      setInfo((prev) => ({
        ...prev,
        batteryLevel: Math.round(batteryRef!.level * 100),
        batteryCharging: batteryRef!.charging,
      }));
    };

    window.addEventListener('online', updateNetwork);
    window.addEventListener('offline', updateNetwork);
    nav.connection?.addEventListener?.('change', updateNetwork);

    if (typeof nav.getBattery === 'function') {
      nav
        .getBattery()
        .then((battery) => {
          batteryRef = battery;
          updateBattery();
          battery.addEventListener?.('levelchange', updateBattery);
          battery.addEventListener?.('chargingchange', updateBattery);
        })
        .catch(() => {
          // Battery API denied or unavailable
        });
    }

    refreshStorage();

    return () => {
      window.removeEventListener('online', updateNetwork);
      window.removeEventListener('offline', updateNetwork);
      nav.connection?.removeEventListener?.('change', updateNetwork);
      batteryRef?.removeEventListener?.('levelchange', updateBattery);
      batteryRef?.removeEventListener?.('chargingchange', updateBattery);
    };
  }, [refreshStorage]);

  return { info, refreshStorage };
}

export function useWakeLock() {
  const [isSupported] = useState(() => typeof navigator !== 'undefined' && 'wakeLock' in navigator);
  const [isActive, setIsActive] = useState(false);
  const lockRef = useRef<WakeLockSentinel | null>(null);

  const request = useCallback(async () => {
    if (!('wakeLock' in navigator)) return false;
    try {
      const sentinel = await navigator.wakeLock.request('screen');
      lockRef.current = sentinel;
      setIsActive(true);
      sentinel.addEventListener('release', () => {
        setIsActive(false);
        lockRef.current = null;
      });
      return true;
    } catch {
      setIsActive(false);
      return false;
    }
  }, []);

  const release = useCallback(async () => {
    if (lockRef.current) {
      try {
        await lockRef.current.release();
      } catch {
        // Already released
      }
      lockRef.current = null;
      setIsActive(false);
    }
  }, []);

  useEffect(() => {
    return () => {
      lockRef.current?.release().catch(() => {});
    };
  }, []);

  return { isSupported, isActive, request, release };
}

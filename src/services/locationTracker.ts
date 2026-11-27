import { useCallback, useEffect, useRef, useState } from 'react';
import { publishRiderTracking } from '../firebase';
import { GpsTrackingStatus } from '../types/dropr';

export interface RiderGpsState {
  status: 'idle' | 'watching' | GpsTrackingStatus;
  coords: {
    lat: number;
    lng: number;
    accuracy: number | null;
    heading: number | null;
    speed: number | null;
  } | null;
  lastFixAtMs: number | null;
  lastSyncedAtMs: number | null;
  isOnline: boolean;
  syncError: string | null;
}

interface UseRiderGpsTrackerParams {
  enabled: boolean;
  riderUid: string | null;
  activeOrderIds: string[];
  syncedOrderIds?: string[];
}

const PUBLISH_INTERVAL_MS = 4000;

export function requestCurrentGpsPosition(): Promise<{
  lat: number;
  lng: number;
  accuracy: number | null;
}> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      reject(new Error('Device geolocation is not supported by this browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: typeof pos.coords.accuracy === 'number' ? pos.coords.accuracy : null,
        });
      },
      (err) => {
        if (err.code === 1) {
          reject(new Error('Location permission denied. Enable GPS access in browser settings.'));
        } else if (err.code === 3) {
          reject(new Error('GPS signal timed out. Try moving near a window or open sky.'));
        } else {
          reject(new Error('Unable to read GPS location right now.'));
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 5000 }
    );
  });
}

export function useRiderGpsTracker({
  enabled,
  riderUid,
  activeOrderIds,
  syncedOrderIds,
}: UseRiderGpsTrackerParams): RiderGpsState {
  const [state, setState] = useState<RiderGpsState>({
    status: 'idle',
    coords: null,
    lastFixAtMs: null,
    lastSyncedAtMs: null,
    isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
    syncError: null,
  });

  const latestFixRef = useRef<RiderGpsState['coords']>(null);
  const latestStatusRef = useRef<GpsTrackingStatus>('stopped');
  const lastPublishMsRef = useRef<number>(0);
  const targetSyncedIds = syncedOrderIds ?? activeOrderIds;
  const syncedOrderIdsRef = useRef<string[]>(targetSyncedIds);
  syncedOrderIdsRef.current = targetSyncedIds;

  const flushTrackingToFirestore = useCallback(
    async (forceStatus?: GpsTrackingStatus) => {
      if (!riderUid || syncedOrderIdsRef.current.length === 0) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setState((prev) => ({
          ...prev,
          isOnline: false,
          syncError: 'Network offline — waiting to reconnect to publish GPS.',
        }));
        return;
      }

      const statusToSend = forceStatus || latestStatusRef.current;
      const fix = latestFixRef.current;
      const active = statusToSend === 'active' && fix !== null;

      try {
        await Promise.all(
          syncedOrderIdsRef.current.map((orderId) =>
            publishRiderTracking(orderId, riderUid, {
              active,
              gpsStatus: statusToSend,
              lat: active && fix ? fix.lat : null,
              lng: active && fix ? fix.lng : null,
              accuracy: active && fix ? fix.accuracy : null,
              heading: active && fix ? fix.heading : null,
              speed: active && fix ? fix.speed : null,
            })
          )
        );
        lastPublishMsRef.current = Date.now();
        setState((prev) => ({
          ...prev,
          isOnline: true,
          lastSyncedAtMs: Date.now(),
          syncError: null,
        }));
      } catch (err) {
        setState((prev) => ({
          ...prev,
          syncError:
            err instanceof Error ? err.message : 'Unable to sync GPS to Firebase.',
        }));
      }
    },
    [riderUid]
  );

  useEffect(() => {
    const handleOnline = () => {
      setState((prev) => ({ ...prev, isOnline: true, syncError: null }));
      if (enabled && riderUid && syncedOrderIdsRef.current.length > 0) {
        void flushTrackingToFirestore();
      }
    };
    const handleOffline = () => {
      setState((prev) => ({
        ...prev,
        isOnline: false,
        syncError: 'Network offline — live GPS updates paused until reconnected.',
      }));
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [enabled, riderUid, flushTrackingToFirestore]);

  const activeOrderKey = activeOrderIds.join(',');
  const syncedOrderKey = targetSyncedIds.join(',');

  useEffect(() => {
    const shouldWatch = enabled && activeOrderIds.length > 0;
    if (!shouldWatch) {
      latestStatusRef.current = 'stopped';
      latestFixRef.current = null;
      setState((prev) => ({
        ...prev,
        status: enabled ? 'idle' : 'stopped',
        coords: null,
      }));
      return;
    }

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      latestStatusRef.current = 'unavailable';
      setState((prev) => ({
        ...prev,
        status: 'unavailable',
        coords: null,
        syncError: 'Device geolocation API is unavailable in this browser.',
      }));
      void flushTrackingToFirestore('unavailable');
      return;
    }

    setState((prev) => ({ ...prev, status: 'watching', syncError: null }));

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        const nextCoords = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy:
            typeof position.coords.accuracy === 'number' ? position.coords.accuracy : null,
          heading:
            typeof position.coords.heading === 'number' && !Number.isNaN(position.coords.heading)
              ? position.coords.heading
              : null,
          speed:
            typeof position.coords.speed === 'number' && !Number.isNaN(position.coords.speed)
              ? position.coords.speed
              : null,
        };
        latestFixRef.current = nextCoords;
        latestStatusRef.current = 'active';
        const now = Date.now();
        setState((prev) => ({
          ...prev,
          status: 'active',
          coords: nextCoords,
          lastFixAtMs: now,
          syncError: null,
        }));

        if (
          riderUid &&
          syncedOrderIdsRef.current.length > 0 &&
          now - lastPublishMsRef.current >= PUBLISH_INTERVAL_MS - 400
        ) {
          void flushTrackingToFirestore('active');
        }
      },
      (geoErr) => {
        const mapped: GpsTrackingStatus =
          geoErr.code === 1
            ? 'permission_denied'
            : geoErr.code === 3
            ? 'timeout'
            : 'unavailable';
        latestStatusRef.current = mapped;
        latestFixRef.current = null;
        setState((prev) => ({
          ...prev,
          status: mapped,
          coords: null,
          syncError:
            mapped === 'permission_denied'
              ? 'Location permission denied. Enable GPS access in browser settings.'
              : mapped === 'timeout'
              ? 'GPS signal timed out while acquiring coordinates.'
              : 'Device GPS is turned off or unavailable.',
        }));
        if (riderUid && syncedOrderIdsRef.current.length > 0) {
          void flushTrackingToFirestore(mapped);
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 2000,
        timeout: 12000,
      }
    );

    const intervalId = window.setInterval(() => {
      if (
        riderUid &&
        syncedOrderIdsRef.current.length > 0 &&
        latestStatusRef.current === 'active' &&
        latestFixRef.current
      ) {
        void flushTrackingToFirestore('active');
      }
    }, PUBLISH_INTERVAL_MS);

    return () => {
      navigator.geolocation.clearWatch(watchId);
      window.clearInterval(intervalId);
    };
  }, [
    enabled,
    riderUid,
    activeOrderKey,
    syncedOrderKey,
    activeOrderIds.length,
    flushTrackingToFirestore,
  ]);

  return state;
}

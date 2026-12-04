import { NativeEventEmitter, NativeModules, Platform } from 'react-native';

export const IA_FIX_MAX_AGE_MS = 10000;

export type IndoorAtlasFix = {
  latitude: number;
  longitude: number;
  floorLevel: number;
};

export type IndoorAtlasFloorPlan = {
  id: string;
  name: string;
  floorLevel: number;
  url: string;
  corners: [
    [number, number],
    [number, number],
    [number, number],
    [number, number],
  ];
};

type NativeIndoorAtlas = {
  start: () => Promise<boolean>;
  stop: () => void;
  addListener: (eventName: string) => void;
  removeListeners: (count: number) => void;
};

const nativeModule =
  (NativeModules.IndoorAtlas as NativeIndoorAtlas | undefined) ?? null;
const emitter = nativeModule
  ? new NativeEventEmitter(NativeModules.IndoorAtlas)
  : null;
let running = false;

export async function startIndoorAtlas(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return false;
  }
  if (!nativeModule) {
    console.warn(
      'IndoorAtlas native module is not registered: rebuild the app after adding IndoorAtlasPackage',
    );
    return false;
  }
  if (running) {
    return true;
  }
  await nativeModule.start();
  running = true;
  return true;
}

export function stopIndoorAtlas(): void {
  if (!nativeModule || !running) {
    return;
  }
  nativeModule.stop();
  running = false;
}

export function onIndoorAtlasFloorPlan(
  listener: (plan: IndoorAtlasFloorPlan | null) => void,
): () => void {
  if (!emitter) {
    return () => {};
  }
  const subscription = emitter.addListener('IndoorAtlasFloorPlan', listener);
  return () => subscription.remove();
}

export function onIndoorAtlasFix(
  listener: (fix: IndoorAtlasFix) => void,
): () => void {
  if (!emitter) {
    return () => {};
  }
  const subscription = emitter.addListener('IndoorAtlasLocation', listener);
  return () => subscription.remove();
}

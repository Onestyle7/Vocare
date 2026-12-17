import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};
const ready = () => true;
const loading = () => false;

// Wait for the client submit handler before accepting recovery credentials.
export function useRecoveryReady() {
  return useSyncExternalStore(subscribe, ready, loading);
}

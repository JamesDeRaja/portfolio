import { useSyncExternalStore } from "react";
import { createBlockSound, type BlockSound } from "./blockSound";

/** One sound switch for the whole site, off until somebody turns it on. */
let player: BlockSound | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export function toggleSound() {
  if (player) {
    player.dispose();
    player = null;
  } else player = createBlockSound();
  listeners.forEach((listener) => listener());
}

/** The sounds, or nothing while they are off. */
export const sound = () => player;

export const useSoundOn = () =>
  useSyncExternalStore(
    subscribe,
    () => player !== null,
    () => false,
  );

/** A tap of vibration, on phones that allow it. */
export function buzz(milliseconds: number) {
  if (typeof navigator !== "undefined" && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(milliseconds);
}

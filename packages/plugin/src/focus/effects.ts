// Sound and system notification at the end of a countdown or break
import { hostSupports } from "../hostFeatures";
import type { FocusEffects } from "./timer";

/** A short two-tone chime, generated with the Web Audio API (no sound file is shipped) */
export function playChime() {
  try {
    const Ctx = (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext
      ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const tone = (freq: number, at: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + at);
      gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + 0.45);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + at);
      osc.stop(ctx.currentTime + at + 0.5);
    };
    tone(880, 0);
    tone(1318.5, 0.18);
    window.setTimeout(() => void ctx.close().catch(() => {}), 1200);
  } catch {
    // No audio on this device: the notice is enough
  }
}

/** Asks for the permission to show notifications while the user has not decided yet */
function allowNotifications() {
  try {
    if (window.Notification?.permission === "default") void window.Notification.requestPermission().catch(() => {});
  } catch {
    // Unsupported: nothing will be shown
  }
}

/** A system notification; if the platform refuses it, nothing is shown and no error either */
export function showNotification(title: string, body: string) {
  try {
    const N = (window as unknown as { Notification?: typeof Notification }).Notification;
    if (!N) return;
    const show = () => new N(title, { body, silent: true });
    if (N.permission === "granted") show();
    else if (N.permission !== "denied") void N.requestPermission().then((p) => p === "granted" && show()).catch(() => {});
  } catch {
    // Refused or unsupported
  }
}

export function defaultEffects(isMobile: boolean): FocusEffects {
  const notifications = hostSupports("notifications");
  return {
    sound: playChime,
    notify: notifications ? showNotification : () => {},
    allowNotify: notifications ? allowNotifications : undefined,
    hasFocus: () => document.hasFocus(),
    isMobile,
  };
}

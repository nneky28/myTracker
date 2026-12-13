"use client";

import { useEffect, useRef } from "react";
import { useWellness } from "@/lib/store";
import { isWithinQuietHours, sendLocalPwaNotification } from "@/lib/notifications";

const FIRED_KEY = "myfit_fired_notifications_v1";

function getFiredSet(): Set<string> {
  try {
    const raw = window.localStorage.getItem(FIRED_KEY);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

function markFired(key: string) {
  try {
    const set = getFiredSet();
    set.add(key);
    // Keep only recent 100 entries
    const arr = Array.from(set).slice(-100);
    window.localStorage.setItem(FIRED_KEY, JSON.stringify(arr));
  } catch {
    // ignore
  }
}

/**
 * Background client scheduler that fires:
 * 1. User-configured reminders (Time to eat, Time off eating, Hydration, Weight, Sleep, Workout)
 * 2. Active fasting completion ("Your eating window is open — time to eat!")
 */
export function NotificationScheduler() {
  const { state, today } = useWellness();
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return;

    const checkSchedules = () => {
      if (Notification.permission !== "granted") return;

      const current = stateRef.current;
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");
      const nowHHmm = `${hh}:${mm}`;
      const fired = getFiredSet();

      // 1. Check active fasting completion ("Time to eat!")
      const activeFast = current.fastingSessions.find((f) => f.status === "active");
      if (activeFast) {
        const endMs =
          new Date(activeFast.startedAt).getTime() + activeFast.plannedHours * 3600 * 1000;
        const fastDoneKey = `fast_done_${activeFast.id}`;
        if (Date.now() >= endMs && !fired.has(fastDoneKey)) {
          markFired(fastDoneKey);
          void sendLocalPwaNotification({
            title: "Eating window open — time to eat",
            body: `You completed your ${activeFast.preset} (${activeFast.plannedHours}h) fasting window. Nourish yourself calmly.`,
            url: "/fasting",
            tag: "myfit-fast-complete",
          });
        }
      }

      // 2. Respect quiet hours for routine reminders
      if (
        isWithinQuietHours(
          nowHHmm,
          current.preferences.quietHoursStart,
          current.preferences.quietHoursEnd
        )
      ) {
        return;
      }

      // 3. Check user-configured daily reminders
      for (const rem of current.preferences.reminders) {
        if (!rem.enabled) continue;
        if (rem.timeLocal !== nowHHmm) continue;
        const fireKey = `rem_${rem.id}_${today}_${nowHHmm}`;
        if (fired.has(fireKey)) continue;

        markFired(fireKey);

        const routeMap: Record<string, string> = {
          meal: "/nutrition",
          hydration: "/",
          weight: "/progress",
          workout: "/activity",
          sleep: "/activity?tab=sleep",
          habit: "/fasting",
        };

        void sendLocalPwaNotification({
          title: rem.label,
          body:
            rem.type === "hydration"
              ? "A quick glass of water keeps your energy steady."
              : rem.type === "meal"
              ? "Take a calm moment to eat well and log your meal."
              : rem.type === "habit"
              ? "Gentle reminder for your eating window rhythm."
              : "Take a moment for your daily wellness check-in.",
          url: routeMap[rem.type] ?? "/",
          tag: `myfit-${rem.id}`,
        });
      }
    };

    checkSchedules();
    const timer = setInterval(checkSchedules, 30_000);
    return () => clearInterval(timer);
  }, [today]);

  return null;
}

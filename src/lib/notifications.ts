/**
 * Notification & Web Push helpers for MyFit Companion PWA.
 * Supports:
 * - Immediate & scheduled local PWA notifications via Service Worker
 * - Quiet hours enforcement
 * - Optional Web Push subscription when NEXT_PUBLIC_VAPID_PUBLIC_KEY is configured
 */

export function isWithinQuietHours(
  nowHHmm: string,
  quietStart: string,
  quietEnd: string
): boolean {
  if (!quietStart || !quietEnd || quietStart === quietEnd) return false;
  if (quietStart < quietEnd) {
    return nowHHmm >= quietStart && nowHHmm < quietEnd;
  }
  // Overnight quiet hours (e.g. 22:00 -> 07:00)
  return nowHHmm >= quietStart || nowHHmm < quietEnd;
}

export function getNotificationPermissionState(): NotificationPermission | "unsupported" {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<
  NotificationPermission | "unsupported"
> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  if (Notification.permission === "granted") return "granted";
  return Notification.requestPermission();
}

export async function sendLocalPwaNotification(params: {
  title: string;
  body: string;
  url?: string;
  tag?: string;
}): Promise<boolean> {
  if (typeof window === "undefined" || !("Notification" in window)) return false;
  if (Notification.permission !== "granted") return false;

  try {
    if ("serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && reg.showNotification) {
        await reg.showNotification(params.title, {
          body: params.body,
          icon: "/icons/icon-192.png",
          badge: "/icons/icon-192.png",
          tag: params.tag ?? "myfit-reminder",
          data: { url: params.url ?? "/" },
        });
        return true;
      }
    }
    new Notification(params.title, {
      body: params.body,
      icon: "/icons/icon-192.png",
      tag: params.tag ?? "myfit-reminder",
    });
    return true;
  } catch {
    return false;
  }
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function subscribeToWebPush(): Promise<{
  ok: boolean;
  reason?: string;
}> {
  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!vapidPublicKey) {
    return {
      ok: false,
      reason: "local_only",
    };
  }
  if (typeof window === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window)) {
    return { ok: false, reason: "unsupported" };
  }

  try {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });
    }
    const res = await fetch("/api/push/subscribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(sub.toJSON()),
    });
    return { ok: res.ok };
  } catch {
    return { ok: false, reason: "error" };
  }
}

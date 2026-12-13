"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  BellRing,
  Database,
  Download,
  LogOut,
  Plus,
  RotateCcw,
  Shield,
  Sliders,
  Trash2,
  User,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useWellness } from "@/lib/store";
import {
  getNotificationPermissionState,
  requestNotificationPermission,
  sendLocalPwaNotification,
  subscribeToWebPush,
} from "@/lib/notifications";

export default function SettingsPage() {
  const {
    state,
    today,
    auth,
    syncStatus,
    pendingSyncCount,
    syncNow,
    updateProfile,
    updatePreferences,
    exportDataJson,
    exportMealsCsv,
    resetLocalData,
    signOut,
  } = useWellness();

  const [savedToast, setSavedToast] = useState(false);
  const [notifPermission, setNotifPermission] = useState<string>("default");
  const [newRemLabel, setNewRemLabel] = useState("");
  const [newRemTime, setNewRemTime] = useState("20:00");
  const [newRemType, setNewRemType] = useState<
    "meal" | "hydration" | "weight" | "workout" | "sleep" | "habit"
  >("habit");

  useEffect(() => {
    setNotifPermission(getNotificationPermissionState());
  }, []);

  const flashSaved = () => {
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 2000);
  };

  const handleEnableNotifications = async () => {
    const perm = await requestNotificationPermission();
    setNotifPermission(perm);
    if (perm === "granted") {
      await subscribeToWebPush();
      await sendLocalPwaNotification({
        title: "MyFit Companion notifications enabled",
        body: "You will now receive your gentle eating window, hydration, and check-in reminders.",
        url: "/settings",
        tag: "myfit-welcome-notif",
      });
    }
  };

  const handleTestNotification = async () => {
    if (notifPermission !== "granted") {
      await handleEnableNotifications();
      return;
    }
    await sendLocalPwaNotification({
      title: "Time to eat — MyFit Companion",
      body: "This is a test reminder. Your phone notifications are working!",
      url: "/nutrition",
      tag: "myfit-test",
    });
  };

  const updateReminderTime = (id: string, timeLocal: string) => {
    updatePreferences({
      reminders: state.preferences.reminders.map((r) => (r.id === id ? { ...r, timeLocal } : r)),
    });
    flashSaved();
  };

  const deleteReminder = (id: string) => {
    updatePreferences({
      reminders: state.preferences.reminders.filter((r) => r.id !== id),
    });
    flashSaved();
  };

  const handleAddReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRemLabel.trim()) return;
    updatePreferences({
      reminders: [
        ...state.preferences.reminders,
        {
          id: `rem_${Date.now()}`,
          type: newRemType,
          label: newRemLabel.trim(),
          enabled: true,
          timeLocal: newRemTime,
        },
      ],
    });
    setNewRemLabel("");
    flashSaved();
  };

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleReminder = (id: string) => {
    updatePreferences({
      reminders: state.preferences.reminders.map((r) =>
        r.id === id ? { ...r, enabled: !r.enabled } : r
      ),
    });
    flashSaved();
  };

  return (
    <AppShell
      title="Settings, privacy & account"
      subtitle="Control your profile, reminders, units, and personal data exports."
      action={
        savedToast ? (
          <span className="rounded-full bg-[#EAF0E8] px-3 py-1 text-[11px] font-semibold text-forest">
            Saved
          </span>
        ) : undefined
      }
    >
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile */}
        <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF3EC] text-forest">
                <User size={17} />
              </div>
              <h2 className="text-[16px] font-semibold">Profile details</h2>
            </div>
            <Link
              href="/onboarding"
              className="text-[12px] font-semibold text-forest hover:underline"
            >
              Re-run onboarding
            </Link>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Display name</label>
              <input
                value={state.profile.displayName}
                onChange={(e) => {
                  updateProfile({ displayName: e.target.value });
                  flashSaved();
                }}
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[13px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Time zone</label>
              <select
                value={state.profile.timezone}
                onChange={(e) => {
                  updateProfile({ timezone: e.target.value });
                  flashSaved();
                }}
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[13px]"
              >
                <option value="Africa/Lagos">Africa/Lagos (WAT)</option>
                <option value="Europe/London">Europe/London</option>
                <option value="America/New_York">America/New_York</option>
                <option value="UTC">UTC</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Height (cm)</label>
              <input
                type="number"
                value={state.profile.heightCm}
                onChange={(e) => {
                  updateProfile({ heightCm: parseFloat(e.target.value) || state.profile.heightCm });
                  flashSaved();
                }}
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[13px]"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Goal weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={state.profile.targetWeightKg}
                onChange={(e) => {
                  updateProfile({
                    targetWeightKg: parseFloat(e.target.value) || state.profile.targetWeightKg,
                  });
                  flashSaved();
                }}
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[13px]"
              />
            </div>
          </div>
        </div>

        {/* App Preferences */}
        <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF3EC] text-forest">
              <Sliders size={17} />
            </div>
            <h2 className="text-[16px] font-semibold">Application preferences</h2>
          </div>

          <div className="mt-4 space-y-3">
            <label className="flex items-center justify-between gap-3 rounded-xl border border-line bg-canvas/50 p-3.5 text-[12px]">
              <span>Show optional intermittent fasting module</span>
              <input
                type="checkbox"
                checked={state.profile.fastingEnabled}
                onChange={(e) => {
                  updateProfile({ fastingEnabled: e.target.checked });
                  flashSaved();
                }}
                className="h-4 w-4 accent-forest"
              />
            </label>

            <label className="flex items-center justify-between gap-3 rounded-xl border border-line bg-canvas/50 p-3.5 text-[12px]">
              <span>Add estimated exercise calories to daily food allowance (off by default)</span>
              <input
                type="checkbox"
                checked={state.preferences.addExerciseCaloriesToAllowance}
                onChange={(e) => {
                  updatePreferences({ addExerciseCaloriesToAllowance: e.target.checked });
                  flashSaved();
                }}
                className="h-4 w-4 accent-forest"
              />
            </label>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">
                  Quiet hours start
                </label>
                <input
                  type="time"
                  value={state.preferences.quietHoursStart}
                  onChange={(e) => {
                    updatePreferences({ quietHoursStart: e.target.value });
                    flashSaved();
                  }}
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-muted">
                  Quiet hours end
                </label>
                <input
                  type="time"
                  value={state.preferences.quietHoursEnd}
                  onChange={(e) => {
                    updatePreferences({ quietHoursEnd: e.target.value });
                    flashSaved();
                  }}
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Supportive Reminders & Push Notifications */}
        <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF3EC] text-forest">
                <Bell size={17} />
              </div>
              <div>
                <h2 className="text-[16px] font-semibold">Phone notifications & reminders</h2>
                <p className="text-[11px] text-muted">
                  Time to eat, time off eating, hydration & check-ins.
                </p>
              </div>
            </div>
            <span className="rounded-full bg-[#F2F5F0] px-2.5 py-1 text-[10px] font-semibold capitalize text-forest">
              Status: {notifPermission}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleEnableNotifications()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-3.5 py-2 text-[12px] font-semibold text-white transition hover:bg-[#1B3C2E]"
            >
              <BellRing size={14} />{" "}
              {notifPermission === "granted" ? "Notifications active" : "Enable phone notifications"}
            </button>
            <button
              type="button"
              onClick={() => void handleTestNotification()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-canvas px-3.5 py-2 text-[12px] font-semibold text-forest hover:border-sage"
            >
              Send test notification
            </button>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-muted">
            On iPhone, install MyFit to your Home Screen (Share → Add to Home Screen) first, then
            tap Enable above.
          </p>

          <div className="mt-4 space-y-2.5">
            {state.preferences.reminders.map((rem) => (
              <div
                key={rem.id}
                className="flex flex-col gap-2.5 rounded-xl border border-line bg-canvas/50 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold leading-snug">{rem.label}</p>
                  <p className="text-[10px] capitalize text-muted">{rem.type}</p>
                </div>
                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <input
                    type="time"
                    value={rem.timeLocal}
                    onChange={(e) => updateReminderTime(rem.id, e.target.value)}
                    className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-[12px]"
                  />
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={rem.enabled}
                      onChange={() => toggleReminder(rem.id)}
                      className="h-4 w-4 accent-forest"
                    />
                    <button
                      type="button"
                      onClick={() => deleteReminder(rem.id)}
                      aria-label="Delete reminder"
                      className="rounded-lg p-1 text-muted hover:text-[#A44A4A]"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleAddReminder} className="mt-3 grid gap-2 sm:grid-cols-[1fr_92px_auto]">
            <input
              value={newRemLabel}
              onChange={(e) => setNewRemLabel(e.target.value)}
              placeholder="Add reminder (e.g. Time off eating)"
              className="rounded-xl border border-line bg-canvas px-3 py-2 text-[12px]"
            />
            <input
              type="time"
              value={newRemTime}
              onChange={(e) => setNewRemTime(e.target.value)}
              className="rounded-xl border border-line bg-canvas px-2 py-2 text-[12px]"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#EAF0E8] px-3 py-2 text-[12px] font-semibold text-forest"
            >
              <Plus size={14} /> Add
            </button>
          </form>
        </div>

        {/* Privacy, Supabase Sync & Data Export */}
        <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF3EC] text-forest">
              <Shield size={17} />
            </div>
            <h2 className="text-[16px] font-semibold">Privacy, sync & data control</h2>
          </div>

          <div className="mt-4 rounded-xl bg-[#F4F6F1] p-3.5 text-[12px] text-[#4C5B51]">
            <p className="flex items-center gap-1.5 font-semibold text-forest">
              <Database size={14} />
              {auth.userEmail
                ? `Connected to Supabase as ${auth.userEmail}`
                : auth.isSupabaseReady
                ? "Supabase configured — sign in to sync"
                : "Local PWA mode active"}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              Your records stay private on this device in local mode. Add{" "}
              <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
              to <code>.env.local</code> and run the SQL migrations in <code>supabase/migrations/</code>{" "}
              to enable Supabase Auth & Row Level Security cloud sync.
            </p>
          </div>

          <div className="mt-4 flex flex-wrap gap-2.5">
            {auth.userEmail && (
              <button
                onClick={() => void syncNow()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-forest px-3.5 py-2 text-[12px] font-semibold text-white"
              >
                <Database size={14} />{" "}
                {syncStatus === "syncing"
                  ? "Syncing..."
                  : pendingSyncCount > 0
                  ? `Sync now (${pendingSyncCount} pending)`
                  : "Sync now"}
              </button>
            )}
            <button
              onClick={() =>
                downloadFile(exportDataJson(), `myfit-backup-${today}.json`, "application/json")
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-canvas px-3.5 py-2 text-[12px] font-semibold text-forest hover:border-sage"
            >
              <Download size={14} /> Export JSON backup
            </button>
            <button
              onClick={() =>
                downloadFile(exportMealsCsv(), `myfit-meals-${today}.csv`, "text/csv;charset=utf-8;")
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-canvas px-3.5 py-2 text-[12px] font-semibold text-forest hover:border-sage"
            >
              <Download size={14} /> Export meals CSV
            </button>
            <button
              onClick={() => {
                if (window.confirm("Reset local demo data to the initial state?")) {
                  resetLocalData();
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8CECE] bg-[#FDF6F6] px-3.5 py-2 text-[12px] font-semibold text-[#9C3E3E]"
            >
              <RotateCcw size={14} /> Reset local data
            </button>
            {auth.userEmail && (
              <button
                onClick={signOut}
                className="inline-flex items-center gap-1.5 rounded-xl border border-line px-3.5 py-2 text-[12px] font-semibold text-muted"
              >
                <LogOut size={14} /> Sign out
              </button>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

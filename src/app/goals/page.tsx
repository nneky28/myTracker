"use client";

import React, { useState } from "react";
import { CheckCircle2, PauseCircle, PlayCircle, Plus, Target, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { useWellness } from "@/lib/store";
import type { GoalType } from "@/types/wellness";

const GOAL_TYPES: { value: GoalType; label: string }[] = [
  { value: "body", label: "Body & weight" },
  { value: "nutrition", label: "Nutrition" },
  { value: "hydration", label: "Hydration" },
  { value: "activity", label: "Activity" },
  { value: "lifestyle", label: "Lifestyle & sleep" },
];

export default function GoalsPage() {
  const { state, today, addGoal, updateGoal, deleteGoal } = useWellness();

  const [goalType, setGoalType] = useState<GoalType>("lifestyle");
  const [title, setTitle] = useState("");
  const [targetValue, setTargetValue] = useState("");
  const [note, setNote] = useState("");

  const activeGoals = state.goals.filter((g) => g.status === "active");
  const otherGoals = state.goals.filter((g) => g.status !== "active");

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const num = parseFloat(targetValue);

    addGoal({
      goalType,
      title: title.trim(),
      status: "active",
      effectiveFrom: today,
      dailyCalorieTarget: goalType === "nutrition" && !Number.isNaN(num) ? Math.round(num) : undefined,
      dailyWaterTargetMl: goalType === "hydration" && !Number.isNaN(num) ? Math.round(num) : undefined,
      targetWeightKg: goalType === "body" && !Number.isNaN(num) ? num : undefined,
      weeklyWorkoutTarget: goalType === "activity" && !Number.isNaN(num) ? Math.round(num) : undefined,
      sleepTargetHours: goalType === "lifestyle" && !Number.isNaN(num) ? num : undefined,
      note: note.trim() || undefined,
    });

    setTitle("");
    setTargetValue("");
    setNote("");
  };

  return (
    <AppShell
      title="Goals & habits"
      subtitle="Create, pause, or update personal goals anytime. Previous goals stay in history so past reports remain accurate."
    >
      <div className="grid gap-6 lg:grid-cols-[1.15fr_1fr]">
        {/* Active & Historical Goals */}
        <div className="space-y-5">
          <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6">
            <h2 className="text-[16px] font-semibold">Active goals ({activeGoals.length})</h2>
            <div className="mt-4 space-y-3">
              {activeGoals.map((goal) => (
                <div
                  key={goal.id}
                  className="rounded-2xl border border-line bg-canvas/50 p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="inline-block rounded-full bg-[#EAF0E8] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-forest">
                        {goal.goalType}
                      </span>
                      <h3 className="mt-1.5 text-[14px] font-semibold text-ink">{goal.title}</h3>
                      <p className="mt-0.5 text-[12px] text-forest">
                        {goal.dailyCalorieTarget && `${goal.dailyCalorieTarget} kcal / day`}
                        {goal.dailyWaterTargetMl && `${goal.dailyWaterTargetMl} ml / day`}
                        {goal.targetWeightKg && `Target: ${goal.targetWeightKg} kg`}
                        {goal.weeklyWorkoutTarget && `${goal.weeklyWorkoutTarget} sessions / week`}
                        {goal.sleepTargetHours && `${goal.sleepTargetHours} hours / night`}
                      </p>
                      <p className="mt-1 text-[11px] text-muted">
                        Effective from {goal.effectiveFrom}
                        {goal.note ? ` · ${goal.note}` : ""}
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        title="Pause goal"
                        onClick={() => updateGoal(goal.id, { status: "paused" })}
                        className="rounded-lg p-1.5 text-muted hover:bg-white hover:text-ink"
                      >
                        <PauseCircle size={16} />
                      </button>
                      <button
                        title="Mark completed"
                        onClick={() =>
                          updateGoal(goal.id, { status: "completed", effectiveTo: today })
                        }
                        className="rounded-lg p-1.5 text-muted hover:bg-white hover:text-forest"
                      >
                        <CheckCircle2 size={16} />
                      </button>
                      <button
                        title="Delete goal"
                        onClick={() => deleteGoal(goal.id)}
                        className="rounded-lg p-1.5 text-muted hover:bg-white hover:text-[#A44A4A]"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {otherGoals.length > 0 && (
            <div className="rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6">
              <h2 className="text-[15px] font-semibold text-muted">
                Paused & historical goals ({otherGoals.length})
              </h2>
              <div className="mt-3 space-y-2.5">
                {otherGoals.map((goal) => (
                  <div
                    key={goal.id}
                    className="flex items-center justify-between rounded-xl border border-line bg-canvas/40 px-4 py-3"
                  >
                    <div>
                      <p className="text-[13px] font-semibold text-ink">
                        {goal.title}{" "}
                        <span className="text-[11px] font-normal capitalize text-muted">
                          ({goal.status})
                        </span>
                      </p>
                      <p className="text-[11px] text-muted">
                        {goal.effectiveFrom}
                        {goal.effectiveTo ? ` → ${goal.effectiveTo}` : ""}
                      </p>
                    </div>
                    <button
                      onClick={() => updateGoal(goal.id, { status: "active", effectiveTo: undefined })}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#EFF4EC] px-2.5 py-1.5 text-[11px] font-semibold text-forest"
                    >
                      <PlayCircle size={13} /> Resume
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Create New Goal */}
        <form
          onSubmit={handleCreateGoal}
          className="h-fit rounded-[22px] border border-line bg-white p-5 shadow-soft sm:p-6"
        >
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EFF3EC] text-forest">
              <Target size={18} />
            </div>
            <h2 className="text-[16px] font-semibold">Add a new goal</h2>
          </div>

          <div className="mt-4 space-y-3.5">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Goal area</label>
              <select
                value={goalType}
                onChange={(e) => setGoalType(e.target.value as GoalType)}
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2.5 text-[12px]"
              >
                {GOAL_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Goal title</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Walk 4 times a week or Drink 2.5L daily"
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2.5 text-[12px]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">
                Numeric target (optional — kcal, ml, kg, sessions, or hours)
              </label>
              <input
                type="number"
                step="0.1"
                value={targetValue}
                onChange={(e) => setTargetValue(e.target.value)}
                placeholder="e.g. 2500"
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2.5 text-[12px]"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-medium text-muted">Note (optional)</label>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Why this matters to you"
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2.5 text-[12px]"
              />
            </div>

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-forest py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#1B3C2E]"
            >
              <Plus size={15} /> Create goal
            </button>
          </div>
        </form>
      </div>
    </AppShell>
  );
}

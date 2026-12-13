"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function WeightTrendChart({
  data,
  targetWeightKg,
}: {
  data: { label: string; weightKg: number; movingAvgKg: number }[];
  targetWeightKg: number;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E7EAE2" />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#7E8980" }} />
        <YAxis domain={["auto", "auto"]} tick={{ fontSize: 11, fill: "#7E8980" }} />
        <Tooltip />
        <ReferenceLine
          y={targetWeightKg}
          stroke="#A9BCA8"
          strokeDasharray="4 4"
          label={{ value: `Goal ${targetWeightKg}kg`, fill: "#234C3B", fontSize: 10 }}
        />
        <Line
          type="monotone"
          dataKey="weightKg"
          name="Weight (kg)"
          stroke="#234C3B"
          strokeWidth={2.5}
          dot={{ r: 4, fill: "#234C3B" }}
        />
        <Line
          type="monotone"
          dataKey="movingAvgKg"
          name="7-entry moving avg"
          stroke="#89A892"
          strokeWidth={2}
          strokeDasharray="5 5"
          dot={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function MeasurementsTrendChart({
  data,
}: {
  data: { label: string; waist?: number; hips?: number; chest?: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 10, right: 16, left: -10, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E7EAE2" />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#7E8980" }} />
        <YAxis domain={["auto", "auto"]} tick={{ fontSize: 11, fill: "#7E8980" }} />
        <Tooltip />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        <Line type="monotone" dataKey="waist" name="Waist (cm)" stroke="#234C3B" strokeWidth={2.5} connectNulls />
        <Line type="monotone" dataKey="hips" name="Hips (cm)" stroke="#6D9CA3" strokeWidth={2} connectNulls />
        <Line type="monotone" dataKey="chest" name="Chest (cm)" stroke="#A9BCA8" strokeWidth={2} connectNulls />
      </LineChart>
    </ResponsiveContainer>
  );
}

export function HydrationBarChart({
  data,
  targetMl,
}: {
  data: { date: string; ml: number }[];
  targetMl: number;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 10, right: 10, left: -14, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E7EAE2" />
        <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#7E8980" }} />
        <YAxis tick={{ fontSize: 11, fill: "#7E8980" }} />
        <Tooltip />
        <ReferenceLine y={targetMl} stroke="#234C3B" strokeDasharray="4 4" />
        <Bar dataKey="ml" name="Water (ml)" fill="#77A9AD" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function NutritionTrendChart({
  data,
  calorieTarget,
}: {
  data: { label: string; calories: number; protein: number }[];
  calorieTarget: number;
}) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 10, right: 10, left: -14, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E7EAE2" />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#7E8980" }} />
        <YAxis tick={{ fontSize: 11, fill: "#7E8980" }} />
        <Tooltip />
        <ReferenceLine
          y={calorieTarget}
          stroke="#234C3B"
          strokeDasharray="4 4"
          label={{ value: `Target ${calorieTarget}`, fill: "#234C3B", fontSize: 10 }}
        />
        <Bar dataKey="calories" name="Calories (kcal)" fill="#234C3B" radius={[6, 6, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

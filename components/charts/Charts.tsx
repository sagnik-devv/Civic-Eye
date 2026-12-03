"use client";

import React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const TOOLTIP_STYLE: React.CSSProperties = {
  backgroundColor: "#163300",
  border: "1px solid #9fe870",
  borderRadius: "10px",
  color: "#ffffff",
  fontSize: "12px",
  padding: "8px 12px",
};

export function ComplaintTrendsChart({
  data,
}: {
  data: { day: string; reported: number; resolved: number }[];
}) {
  return (
    <div style={{ width: "100%", height: 280 }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e8ebe6" />
          <XAxis dataKey="day" tick={{ fontSize: 12, fill: "#6a6c6a" }} />
          <YAxis tick={{ fontSize: 12, fill: "#6a6c6a" }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          <Area
            type="monotone"
            dataKey="reported"
            name="Reported"
            stroke="#163300"
            strokeWidth={2.5}
            fill="#e2f6d5"
          />
          <Area
            type="monotone"
            dataKey="resolved"
            name="Resolved"
            stroke="#054d28"
            strokeWidth={2.5}
            fill="#9fe870"
            fillOpacity={0.55}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

const CATEGORY_COLORS = ["#163300", "#054d28", "#0b4c72", "#9fe870", "#cb272f", "#454745"];

export function CategoryDistributionChart({
  data,
}: {
  data: { category: string; count: number }[];
}) {
  return (
    <div style={{ width: "100%", height: 280 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e8ebe6" />
          <XAxis
            dataKey="category"
            tick={{ fontSize: 11, fill: "#6a6c6a" }}
            interval={0}
            tickFormatter={(v: string) => v.split(" ")[0]}
          />
          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#6a6c6a" }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Bar dataKey="count" name="Complaints" radius={[6, 6, 0, 0]}>
            {data.map((_, idx) => (
              <Cell key={idx} fill={CATEGORY_COLORS[idx % CATEGORY_COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function LocalityBarChart({
  data,
}: {
  data: { locality: string; count: number; resolved: number }[];
}) {
  return (
    <div style={{ width: "100%", height: 280 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e8ebe6" />
          <XAxis dataKey="locality" tick={{ fontSize: 11, fill: "#6a6c6a" }} />
          <YAxis tick={{ fontSize: 12, fill: "#6a6c6a" }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          <Bar dataKey="count" name="Total Issues" fill="#163300" radius={[6, 6, 0, 0]} />
          <Bar dataKey="resolved" name="Resolved" fill="#9fe870" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DepartmentPerformanceChart({
  data,
}: {
  data: { name: string; pending: number; resolved: number }[];
}) {
  return (
    <div style={{ width: "100%", height: 280 }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e8ebe6" />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: "#6a6c6a" }}
            tickFormatter={(v: string) => v.split(" ")[0]}
          />
          <YAxis tick={{ fontSize: 12, fill: "#6a6c6a" }} />
          <Tooltip contentStyle={TOOLTIP_STYLE} />
          <Legend wrapperStyle={{ fontSize: "12px" }} />
          <Bar dataKey="resolved" name="Resolved" fill="#054d28" radius={[6, 6, 0, 0]} />
          <Bar dataKey="pending" name="Pending" fill="#9fe870" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

"use client";

import React from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export type ChartSeriesPoint = {
  label: string;
  services: number;
  products: number;
  onlineRevenue: number;
  offlineRevenue: number;
  customers: number;
};

export default function RevenueAreaChart({
  data,
  metric = "channel",
}: {
  data: ChartSeriesPoint[];
  metric?: "revenue" | "channel" | "customers";
}) {
  if (metric === "customers") {
    return (
      <div className="h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#EFEFEF" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: "#8A8A8A" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fontSize: 11, fill: "#8A8A8A" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                borderRadius: "16px",
                border: "1px solid #f0f0f0",
                fontSize: "12px",
              }}
            />
            <Bar
              dataKey="customers"
              name="Total Customers (Online + Offline)"
              fill="#F96D24"
              radius={[10, 10, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  if (metric === "channel") {
    return (
      <div className="h-[260px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={data}
            margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#EFEFEF" />
            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: "#8A8A8A" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "#8A8A8A" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{
                borderRadius: "16px",
                border: "1px solid #f0f0f0",
                fontSize: "12px",
              }}
            />
            <Bar
              dataKey="onlineRevenue"
              name="Online Revenue (₹)"
              fill="#F96D24"
              radius={[8, 8, 0, 0]}
            />
            <Bar
              dataKey="offlineRevenue"
              name="Offline Walk-In POS (₹)"
              fill="#141414"
              radius={[8, 8, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 10, left: -15, bottom: 0 }}
        >
          <defs>
            <linearGradient id="svcGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#F96D24" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#F96D24" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="prodGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#141414" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#141414" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#EFEFEF" />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: "#8A8A8A" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            tick={{ fontSize: 11, fill: "#8A8A8A" }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              borderRadius: "16px",
              border: "1px solid #f0f0f0",
              fontSize: "12px",
            }}
          />
          <Area
            type="monotone"
            dataKey="services"
            name="Services (₹)"
            stroke="#F96D24"
            strokeWidth={2.5}
            fill="url(#svcGrad)"
          />
          <Area
            type="monotone"
            dataKey="products"
            name="Products (₹)"
            stroke="#141414"
            strokeWidth={2}
            fill="url(#prodGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

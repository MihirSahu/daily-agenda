"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useConvexAuth, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useTheme } from "@/hooks/useTheme";
import {
  DARK_TYPE_COLORS,
  LIGHT_TYPE_COLORS,
  formatDuration,
  type ExportChecklistRecord,
  type ExportFlowRecord,
} from "@/lib/agendaData";
import {
  buildChecklistAverages,
  buildFlowAverages,
  getRangeLabel,
  type AveragesRange,
} from "@/lib/averages";

const RANGE_OPTIONS: AveragesRange[] = ["30d", "90d", "all"];

function formatDayWindow(daysInWindow: number): string {
  if (daysInWindow === 0) {
    return "No completed days available yet.";
  }

  if (daysInWindow === 1) {
    return "1 completed day";
  }

  return `${daysInWindow} completed days`;
}

function getYesterdayLabel(): string {
  const yesterday = new Date();
  yesterday.setHours(0, 0, 0, 0);
  yesterday.setDate(yesterday.getDate() - 1);

  return yesterday.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export default function AveragesPage() {
  const { isAuthenticated, isLoading: isConvexLoading } = useConvexAuth();
  const [selectedRange, setSelectedRange] = useState<AveragesRange>("30d");
  const { isDark, toggleTheme } = useTheme();

  const checklistRecords = useQuery(
    api.checklists.getAll,
    isAuthenticated ? {} : "skip"
  );
  const flowRecords = useQuery(
    api.flowSessions.getAll,
    isAuthenticated ? {} : "skip"
  );

  const isLoading =
    isConvexLoading ||
    (isAuthenticated &&
      (checklistRecords === undefined || flowRecords === undefined));

  const checklistStats = useMemo(
    () =>
      buildChecklistAverages(
        (checklistRecords || []) as ExportChecklistRecord[],
        selectedRange
      ),
    [checklistRecords, selectedRange]
  );
  const flowStats = useMemo(
    () =>
      buildFlowAverages(
        (flowRecords || []) as ExportFlowRecord[],
        selectedRange
      ),
    [flowRecords, selectedRange]
  );

  const typeColors = isDark ? DARK_TYPE_COLORS : LIGHT_TYPE_COLORS;
  const flowMaxAverage = Math.max(
    ...flowStats.rows.map((row) => row.averageMinutesPerDay),
    0
  );
  const rangeLabel = getRangeLabel(selectedRange);
  const yesterdayLabel = getYesterdayLabel();

  if (isLoading) {
    return <div className="loading">Loading...</div>;
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="app-container">
      <div className="averages-header">
        <div>
          <div className="averages-header-actions">
            <Link href="/" className="btn-back">
              ← Back
            </Link>
          </div>
          <h1>Averages</h1>
          <div className="subtitle">
            {rangeLabel} averages across completed days ending {yesterdayLabel}
          </div>
        </div>
        <button className="btn-theme" onClick={toggleTheme} type="button">
          {isDark ? "☀️" : "🌙"}
        </button>
      </div>

      <div className="averages-range-toggle" aria-label="Select averages range">
        {RANGE_OPTIONS.map((rangeOption) => (
          <button
            key={rangeOption}
            type="button"
            className={`averages-range-pill${
              selectedRange === rangeOption ? " active" : ""
            }`}
            onClick={() => setSelectedRange(rangeOption)}
          >
            {getRangeLabel(rangeOption)}
          </button>
        ))}
      </div>

      <section className="averages-section">
        <div className="averages-section-header">
          <h3>Checklist Averages</h3>
          <p className="averages-helper-text">
            Completion rate by checklist activity across{" "}
            {formatDayWindow(checklistStats.daysInWindow)}. Missing checklist
            days count as zero.
          </p>
        </div>

        {!checklistStats.hasHistory ? (
          <div className="averages-empty-state">
            No checklist history yet.
          </div>
        ) : checklistStats.rows.length === 0 ? (
          <div className="averages-empty-state">
            No completed checklist days in this range.
          </div>
        ) : (
          <div className="averages-list">
            {checklistStats.rows.map((row) => {
              const colors = typeColors[row.type] || typeColors.routine;
              return (
                <div
                  key={row.label}
                  className="average-row"
                  style={{ background: colors.bg }}
                >
                  <div className="average-row-topline">
                    <div className="average-row-title">
                      <span className="average-row-icon">{row.icon}</span>
                      <span style={{ color: colors.text }}>{row.label}</span>
                    </div>
                    <div className="average-row-value" style={{ color: colors.text }}>
                      {Math.round(row.completionRate * 100)}%
                    </div>
                  </div>
                  <div className="average-bar-track">
                    <div
                      className="average-bar-fill"
                      style={{
                        width: `${row.completionRate * 100}%`,
                        background: colors.accent,
                      }}
                    />
                  </div>
                  <div className="average-row-meta">
                    {row.completedSlots}/{row.eligibleSlots} slots completed
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="averages-section">
        <div className="averages-section-header">
          <h3>Flow Averages</h3>
          <p className="averages-helper-text">
            Average quick-add minutes per day across{" "}
            {formatDayWindow(flowStats.daysInWindow)}. Only exact quick-add
            activity names are counted.
          </p>
        </div>

        {!flowStats.hasHistory ? (
          <div className="averages-empty-state">
            No quick-add flow activity history yet.
          </div>
        ) : !flowStats.hasWindowData ? (
          <div className="averages-empty-state">
            No counted quick-add activity in this range.
          </div>
        ) : (
          <div className="averages-list">
            {flowStats.rows.map((row) => {
              const colors = typeColors[row.category] || typeColors.routine;
              const relativeWidth =
                flowMaxAverage > 0
                  ? (row.averageMinutesPerDay / flowMaxAverage) * 100
                  : 0;
              return (
                <div
                  key={row.label}
                  className="average-row"
                  style={{ background: colors.bg }}
                >
                  <div className="average-row-topline">
                    <div className="average-row-title">
                      <span className="average-row-icon">{row.icon}</span>
                      <span style={{ color: colors.text }}>{row.label}</span>
                    </div>
                    <div className="average-row-value" style={{ color: colors.text }}>
                      {formatDuration(row.averageMinutesPerDay * 60000)}/day
                    </div>
                  </div>
                  <div className="average-bar-track">
                    <div
                      className="average-bar-fill"
                      style={{
                        width: `${relativeWidth}%`,
                        background: colors.accent,
                      }}
                    />
                  </div>
                  <div className="average-row-meta">
                    Used {row.daysUsed}/{flowStats.daysInWindow} days
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

"use client";
import Link from "next/link";
import { useState, useEffect, useMemo, useRef } from "react";
import { useUser, SignOutButton } from "@clerk/nextjs";
import JSZip from "jszip";
import { useQuery, useMutation, useConvexAuth, useConvex } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useTheme } from "@/hooks/useTheme";
import {
  BUILTIN_FLOW_SELECT_ITEMS,
  DARK_TYPE_COLORS,
  DEFAULT_FLOW_CATEGORY_KEY,
  displayDate,
  displayLongDate,
  FLOW_CATEGORIES,
  formatDuration,
  formatElapsed,
  formatFlowCategoryLabel,
  formatFlowSelectionName,
  getFlowActivityRelationLabel,
  formatLocalDate,
  formatTime,
  getDefaultDayType,
  getLocalDayEndIso,
  getMonthFolder,
  getScheduleMeta,
  getWeekFolder,
  isoToMinutesSinceMidnight,
  isToday,
  LIGHT_TYPE_COLORS,
  MULTISELECT_CATEGORY_KEY,
  parseDateKey,
  parseScheduleStartMinutes,
  SCHEDULES,
  type ExportChecklistRecord,
  type ExportFlowRecord,
  type FlowActivity,
  type FlowActivityComposition,
  type FlowSelectableItem,
  type ScheduleItem,
} from "@/lib/agendaData";

function buildDailyMarkdownExport(
  date: Date,
  checklist: {
    scheduleLabel: string;
    schedule: ScheduleItem[];
    checked: Record<string, boolean>;
  } | null,
  activities: FlowActivity[]
): string {
  const lines = [`# ${displayLongDate(date)}`, ""];

  if (checklist) {
    const completedCount = checklist.schedule.filter(
      (_, index) => !!checklist.checked[index]
    ).length;
    const totalCount = checklist.schedule.length;
    const completionPct =
      totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    lines.push(`- Schedule: ${checklist.scheduleLabel}`);
    lines.push(`- Completion: ${completionPct}% (${completedCount}/${totalCount})`);
  } else {
    lines.push(`- Schedule: Flow only`);
  }

  if (activities.length > 0) {
    const totalFlowMs = activities.reduce((sum, activity) => sum + activity.durationMs, 0);
    lines.push(`- Flow activities: ${activities.length}`);
    lines.push(`- Flow tracked: ${formatDuration(totalFlowMs)}`);
  }

  lines.push("");

  if (checklist) {
    const checklistLines = checklist.schedule.map(
      (item, index) => `- [${checklist.checked[index] ? "x" : " "}] ${item.time} | ${item.label}`
    );

    lines.push("## Checklist");
    lines.push(...checklistLines);
    lines.push("");
  }

  if (activities.length > 0) {
    const categorySums: Record<string, number> = {};
    for (const activity of activities) {
      categorySums[activity.category] = (categorySums[activity.category] || 0) + activity.durationMs;
    }

    const activityLines = activities.map(
      (activity) =>
        `| ${formatTime(activity.startedAt)} | ${activity.name} | ${
          getFlowActivityRelationLabel(activity) || "—"
        } | ${formatFlowCategoryLabel(activity.category)} | ${formatDuration(activity.durationMs)} |`
    );

    const summaryLines = Object.entries(categorySums)
      .sort(([, a], [, b]) => b - a)
      .map(([category, ms]) => `- ${formatFlowCategoryLabel(category)}: ${formatDuration(ms)}`);

    lines.push("## Flow Activity Log");
    lines.push("| Time | Activity | Relation | Category | Duration |");
    lines.push("|------|----------|----------|----------|----------|");
    lines.push(...activityLines);
    lines.push("");
    lines.push("## Flow Category Summary");
    lines.push(...summaryLines);
    lines.push("");
  }

  lines.push("## Notes");
  lines.push("");

  return lines.join("\n");
}

function getProgressColor(pct: number): string {
  if (pct >= 80) return "#4a7c3f";
  if (pct >= 50) return "#c9a83e";
  if (pct >= 25) return "#e8943a";
  return "#a0a0a0";
}

function downloadBlobFile(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function FlowRelationBadge({ activity }: { activity: FlowActivity }) {
  const relationLabel = getFlowActivityRelationLabel(activity);

  if (!relationLabel) {
    return null;
  }

  return <span className="flow-relation-badge">{relationLabel}</span>;
}

const DEFAULT_MULTISELECT_COMPOSITION_MODE: Exclude<
  FlowActivityComposition,
  "single"
> = "sequential";

export default function HomePage() {
  const { user, isLoaded: isUserLoaded } = useUser();
  const { isAuthenticated, isLoading: isConvexLoading } = useConvexAuth();
  const convex = useConvex();
  const { isDark, toggleTheme } = useTheme();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [isExporting, setIsExporting] = useState(false);
  const [flowActivityName, setFlowActivityName] = useState("");
  const [flowActivityCategory, setFlowActivityCategory] = useState(DEFAULT_FLOW_CATEGORY_KEY);
  const [selectedFlowItems, setSelectedFlowItems] = useState<FlowSelectableItem[]>([]);
  const [flowCompositionMode, setFlowCompositionMode] =
    useState<Exclude<FlowActivityComposition, "single">>(
      DEFAULT_MULTISELECT_COMPOSITION_MODE
    );
  const [showLogForm, setShowLogForm] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const dateStr = formatLocalDate(currentDate);
  const flowDayEndsAt = getLocalDayEndIso(currentDate);
  const loading = !isUserLoaded || isConvexLoading;

  // Convex queries & mutations
  const checklist = useQuery(
    api.checklists.getForDate,
    isAuthenticated ? { date: dateStr } : "skip"
  );
  const history = useQuery(
    api.checklists.getHistory,
    isAuthenticated ? { days: 14 } : "skip"
  );
  const flowSessionRaw = useQuery(
    api.flowSessions.getForDate,
    isAuthenticated ? { date: dateStr } : "skip"
  );
  // Cache resolved flow sessions so navigating away and back doesn't flash
  const flowCacheRef = useRef<Record<string, typeof flowSessionRaw>>({});
  if (flowSessionRaw !== undefined) {
    flowCacheRef.current[dateStr] = flowSessionRaw;
  }
  const flowSession = flowSessionRaw !== undefined
    ? flowSessionRaw
    : flowCacheRef.current[dateStr] ?? undefined;
  const checklistOverride = !!flowSession?.switchedToChecklist;

  const flowHistory = useQuery(
    api.flowSessions.getHistory,
    isAuthenticated ? { days: 14 } : "skip"
  );
  const cleanupStaleFlowSessions = useMutation(api.flowSessions.cleanupStale);
  const activateFlow = useMutation(api.flowSessions.activate);
  const logFlowActivity = useMutation(api.flowSessions.logActivity);
  const deactivateFlow = useMutation(api.flowSessions.deactivate);
  const saveChecklist = useMutation(api.checklists.save).withOptimisticUpdate(
    (localStore, args) => {
      const existing = localStore.getQuery(api.checklists.getForDate, { date: args.date });
      if (existing) {
        localStore.setQuery(api.checklists.getForDate, { date: args.date }, {
          ...existing,
          dayType: args.dayType,
          checked: args.checked,
          updatedAt: new Date().toISOString(),
        });
      }
    }
  );

  useEffect(() => {
    if (!isAuthenticated) return;
    void cleanupStaleFlowSessions({});
  }, [isAuthenticated, cleanupStaleFlowSessions]);

  // Stopwatch tick
  useEffect(() => {
    if (!flowSession?.isActive || !flowSession?.currentSegmentStart) {
      setElapsed(0);
      return;
    }
    const startTime = new Date(flowSession.currentSegmentStart).getTime();
    const tick = () => setElapsed(Math.max(0, Date.now() - startTime));
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [flowSession?.isActive, flowSession?.currentSegmentStart]);

  // Auto-stop at midnight
  useEffect(() => {
    if (!flowSession?.isActive) return;
    const now = new Date();
    const midnight = new Date(now);
    midnight.setDate(midnight.getDate() + 1);
    midnight.setHours(0, 0, 0, 0);
    const msUntilMidnight = midnight.getTime() - now.getTime();
    const timeout = setTimeout(() => {
      deactivateFlow({ date: flowSession.date });
    }, msUntilMidnight);
    return () => clearTimeout(timeout);
  }, [flowSession?.isActive, flowSession?.date, deactivateFlow]);

  const flowSessionLoading = flowSession === undefined;
  const isFlowMode = !!flowSession && (flowSession.isActive || (flowSession.activities?.length > 0)) && !checklistOverride;
  const isFlowActive = !!flowSession?.isActive;
  const viewingToday = isToday(currentDate);
  const hasMultiSelection = selectedFlowItems.length > 1;
  const effectiveFlowActivityCategory = hasMultiSelection
    ? MULTISELECT_CATEGORY_KEY
    : flowActivityCategory;
  const selectedFlowItemIds = useMemo(
    () => new Set(selectedFlowItems.map((item) => item.id)),
    [selectedFlowItems]
  );

  const categorySummary = useMemo(() => {
    if (!flowSession?.activities?.length) return {};
    const summary: Record<string, number> = {};
    for (const act of flowSession.activities) {
      summary[act.category] = (summary[act.category] || 0) + act.durationMs;
    }
    return summary;
  }, [flowSession?.activities]);

  async function handleActivateFlow() {
    await activateFlow({ date: dateStr, dayEndsAt: flowDayEndsAt });
  }

  async function handleSwitchToChecklist() {
    if (flowSession?.isActive && flowSession?.currentSegmentStart) {
      const segmentMs = Date.now() - new Date(flowSession.currentSegmentStart).getTime();
      if (segmentMs > 60000) {
        const minutes = Math.round(segmentMs / 60000);
        if (!confirm(`You have an unlogged ${minutes}-minute segment. Switch to checklist anyway? (The segment will be lost)`)) {
          return;
        }
      }
    }
    await deactivateFlow({ date: dateStr, skipTrailingActivity: true });
  }

  function resetFlowLogDraft() {
    setFlowActivityName("");
    setFlowActivityCategory(DEFAULT_FLOW_CATEGORY_KEY);
    setSelectedFlowItems([]);
    setFlowCompositionMode(DEFAULT_MULTISELECT_COMPOSITION_MODE);
  }

  function handleFlowActivityNameChange(nextName: string) {
    setFlowActivityName(nextName);
    if (selectedFlowItems.length > 0) {
      setSelectedFlowItems([]);
      setFlowCompositionMode(DEFAULT_MULTISELECT_COMPOSITION_MODE);
    }
  }

  function toggleFlowSelectableItem(item: FlowSelectableItem) {
    const nextSelection = selectedFlowItemIds.has(item.id)
      ? selectedFlowItems.filter((selectedItem) => selectedItem.id !== item.id)
      : [...selectedFlowItems, item];
    const nextHasMultiSelection = nextSelection.length > 1;
    const nextCompositionMode: Exclude<FlowActivityComposition, "single"> =
      nextHasMultiSelection && selectedFlowItems.length > 1
        ? flowCompositionMode
        : DEFAULT_MULTISELECT_COMPOSITION_MODE;

    setSelectedFlowItems(nextSelection);
    setFlowActivityName(
      formatFlowSelectionName(
        nextSelection,
        nextHasMultiSelection ? nextCompositionMode : "single"
      )
    );

    if (nextSelection.length === 0) {
      setFlowActivityCategory(DEFAULT_FLOW_CATEGORY_KEY);
      setFlowCompositionMode(DEFAULT_MULTISELECT_COMPOSITION_MODE);
    } else if (nextSelection.length === 1) {
      setFlowActivityCategory(nextSelection[0].category);
      setFlowCompositionMode(DEFAULT_MULTISELECT_COMPOSITION_MODE);
    } else {
      setFlowActivityCategory(MULTISELECT_CATEGORY_KEY);
      setFlowCompositionMode(nextCompositionMode);
    }
  }

  function handleFlowCompositionModeChange(
    nextMode: Exclude<FlowActivityComposition, "single">
  ) {
    setFlowCompositionMode(nextMode);
    if (selectedFlowItems.length > 1) {
      setFlowActivityName(formatFlowSelectionName(selectedFlowItems, nextMode));
    }
  }

  async function handleLogActivity() {
    if (!flowActivityName.trim()) return;
    const selectedComponents = selectedFlowItems.map(({ label, category, icon }) => ({
      label,
      category,
      icon,
    }));
    const compositionMode =
      selectedComponents.length === 0
        ? undefined
        : selectedComponents.length === 1
          ? "single"
          : flowCompositionMode;

    await logFlowActivity({
      date: dateStr,
      name: flowActivityName.trim(),
      category: effectiveFlowActivityCategory,
      ...(compositionMode ? { compositionMode } : {}),
      ...(selectedComponents.length > 0 ? { components: selectedComponents } : {}),
    });
    resetFlowLogDraft();
    setShowLogForm(false);
  }

  const dayType = getDefaultDayType(currentDate);
  const TYPE_COLORS = isDark ? DARK_TYPE_COLORS : LIGHT_TYPE_COLORS;
  const scheduleMeta = getScheduleMeta(dayType);
  const schedule = scheduleMeta.data;
  const checkedCount = Object.values(checked).filter(Boolean).length;
  const totalCount = schedule.length;
  const pct = totalCount > 0 ? Math.round((checkedCount / totalCount) * 100) : 0;
  const completedChecklistItems = schedule.flatMap((item, index) =>
    checked[index] ? [{ item, index }] : []
  );

  // Sync local state from Convex query result
  useEffect(() => {
    if (checklist === undefined) return; // still loading
    if (checklist) {
      setChecked((checklist.checked as Record<string, boolean>) || {});
    } else {
      setChecked({});
    }
  }, [checklist, currentDate]);

  function toggleItem(index: number) {
    const newChecked = { ...checked, [index]: !checked[index] };
    setChecked(newChecked);
    saveChecklist({ date: dateStr, dayType, checked: newChecked });
  }

  function navigateDate(offset: number) {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() + offset);
    setCurrentDate(newDate);
    setChecked({});
  }

  async function exportAllRecords() {
    if (isExporting) return;

    setIsExporting(true);

    try {
      const records = (await convex.query(api.checklists.getAll, {})) as ExportChecklistRecord[];
      const flowRecords = (await convex.query(api.flowSessions.getAll, {})) as ExportFlowRecord[];

      const allDates = Array.from(
        new Set([...records.map((record) => record.date), ...flowRecords.map((record) => record.date)])
      ).sort();

      if (allDates.length === 0) {
        window.alert("No saved records to export yet.");
        return;
      }

      const confirmed = window.confirm(
        `Export ${allDates.length} daily records as a zip archive?`
      );
      if (!confirmed) return;

      const zip = new JSZip();
      const checklistByDate = new Map(records.map((record) => [record.date, record]));
      const flowByDate = new Map(flowRecords.map((record) => [record.date, record]));

      for (const dateKey of allDates) {
        const recordDate = parseDateKey(dateKey);
        const checklistRecord = checklistByDate.get(dateKey);
        const flowRecord = flowByDate.get(dateKey);
        const recordDayType = getDefaultDayType(recordDate);
        const recordSchedule = checklistRecord
          ? SCHEDULES[recordDayType] || {
              data: [],
              label: recordDayType,
              sub: "",
            }
          : null;
        const markdown = buildDailyMarkdownExport(
          recordDate,
          recordSchedule
            ? {
                scheduleLabel: recordSchedule.label,
                schedule: recordSchedule.data,
                checked: checklistRecord?.checked || {},
              }
            : null,
          flowRecord?.activities || []
        );
        const zipPath = [
          String(recordDate.getFullYear()),
          getMonthFolder(recordDate),
          getWeekFolder(recordDate),
          `${dateKey}.md`,
        ].join("/");

        zip.file(zipPath, markdown);
      }

      const archive = await zip.generateAsync({ type: "blob" });
      downloadBlobFile(
        `daily-agenda-export-${formatLocalDate(new Date())}.zip`,
        archive
      );
    } catch (error) {
      console.error(error);
      window.alert("The bulk export failed. Please try again.");
    } finally {
      setIsExporting(false);
    }
  }

  if (loading) return <div className="loading">Loading...</div>;
  if (!isAuthenticated || !user) return null;

  const displayName = user.firstName || user.username || "there";

  // Build streak data for last 14 days
  const historyData = history || {};
  const flowHistoryData = flowHistory || {};
  const streakDays = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateKey = formatLocalDate(d);
    const entry = historyData[dateKey];
    const flowEntry = flowHistoryData[dateKey];
    let completionPct = 0;
    if (entry && entry.checked) {
      const total = getScheduleMeta(getDefaultDayType(d)).data.length || 1;
      const done = Object.values(entry.checked).filter(Boolean).length;
      completionPct = Math.round((done / total) * 100);
    }
    streakDays.push({
      date: d,
      dateStr: dateKey,
      pct: completionPct,
      hasData: !!entry,
      isFlowDay: !!flowEntry && flowEntry.activityCount > 0,
    });
  }

  return (
    <div className="app-container">
      {/* Header */}
      <div className="app-header">
        <div>
          <h1>Daily Checklist</h1>
          <div className="subtitle">Hey {displayName} — check off your day</div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {viewingToday && !flowSessionLoading && (
            isFlowMode ? (
              <button className="btn-flow-toggle" onClick={handleSwitchToChecklist}>
                Checklist
              </button>
            ) : (
              <button className="btn-flow-toggle" onClick={handleActivateFlow}>
                Flow
              </button>
            )
          )}
          <button className="btn-theme" onClick={toggleTheme}>
            {isDark ? "☀️" : "🌙"}
          </button>
          <SignOutButton>
            <button className="btn-theme" title="Log out">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: "block", color: "var(--text-secondary)" }}>
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </button>
          </SignOutButton>
        </div>
      </div>

      {/* Date nav */}
      <div className="date-nav">
        <button onClick={() => navigateDate(-1)}>‹</button>
        <div className="date-display">
          <div className="date-main">
            {displayDate(currentDate)}
            {isToday(currentDate) && <span className="today-badge">TODAY</span>}
          </div>
          <div className="date-sub">{scheduleMeta.label}</div>
        </div>
        <button onClick={() => navigateDate(1)}>›</button>
      </div>

      {flowSessionLoading && viewingToday ? null : <>
      {isFlowMode ? (
        <>
          {/* Flow Mode Panel */}
          {isFlowActive && viewingToday && (
            <div className="flow-stopwatch">
              <div className="flow-stopwatch-time">{formatElapsed(elapsed)}</div>
              <div className="flow-stopwatch-label">current activity</div>
              <div className="flow-stopwatch-actions">
                {!showLogForm ? (
                  <button className="btn-flow-log" onClick={() => setShowLogForm(true)}>
                    Log Activity
                  </button>
                ) : (
                  <div className="flow-log-form">
                    <input
                      className="flow-log-input"
                      type="text"
                      placeholder="What did you just finish?"
                      value={flowActivityName}
                      onChange={(e) => handleFlowActivityNameChange(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleLogActivity()}
                      autoFocus
                    />
                    <div className="flow-preset-section">
                      <div className="flow-preset-label">Quick add</div>
                      <div className="flow-preset-pills">
                        {BUILTIN_FLOW_SELECT_ITEMS.map((item) => (
                          <button
                            key={item.id}
                            className={`flow-preset-pill${selectedFlowItemIds.has(item.id) ? " active" : ""}`}
                            style={{
                              background: selectedFlowItemIds.has(item.id)
                                ? TYPE_COLORS[item.category]?.accent
                                : TYPE_COLORS[item.category]?.bg,
                              color: selectedFlowItemIds.has(item.id)
                                ? "#fff"
                                : TYPE_COLORS[item.category]?.text,
                            }}
                            onClick={() => toggleFlowSelectableItem(item)}
                          >
                            {item.icon} {item.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    {hasMultiSelection && (
                      <div className="flow-composition-section">
                        <div className="flow-preset-label">Multiselect relation</div>
                        <div className="flow-composition-toggle">
                          {([
                            { key: "sequential", label: "Sequential" },
                            { key: "together", label: "Together" },
                          ] as const).map((option) => (
                            <button
                              key={option.key}
                              type="button"
                              className={`flow-composition-pill${
                                flowCompositionMode === option.key ? " active" : ""
                              }`}
                              onClick={() =>
                                handleFlowCompositionModeChange(option.key)
                              }
                            >
                              {option.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="flow-category-pills">
                      {FLOW_CATEGORIES.map((cat) => (
                        <button
                          key={cat.key}
                          className={`flow-category-pill ${effectiveFlowActivityCategory === cat.key ? "active" : ""}`}
                          disabled={hasMultiSelection && cat.key !== MULTISELECT_CATEGORY_KEY}
                          style={{
                            background: effectiveFlowActivityCategory === cat.key
                              ? TYPE_COLORS[cat.key]?.accent
                              : TYPE_COLORS[cat.key]?.bg,
                            color: effectiveFlowActivityCategory === cat.key
                              ? "#fff"
                              : TYPE_COLORS[cat.key]?.text,
                          }}
                          onClick={() => setFlowActivityCategory(cat.key)}
                        >
                          {cat.icon} {cat.label}
                        </button>
                      ))}
                    </div>
                    <div className="flow-log-buttons">
                      <button className="btn-flow-save" onClick={handleLogActivity} disabled={!flowActivityName.trim()}>
                        Save
                      </button>
                      <button className="btn-flow-cancel" onClick={() => { setShowLogForm(false); resetFlowLogDraft(); }}>
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Merged timeline: completed checklist items + flow activities */}
          {(completedChecklistItems.length > 0 || (flowSession?.activities && flowSession.activities.length > 0)) && (
            <div className="flow-activity-list">
              {(() => {
                type FlowMergedEntry =
                  | { kind: "checklist"; item: ScheduleItem; index: number; sortTime: number }
                  | { kind: "flow"; activity: FlowActivity; sortTime: number };

                const merged: FlowMergedEntry[] = [
                  ...completedChecklistItems.map(({ item, index }) => ({
                    kind: "checklist" as const,
                    item,
                    index,
                    sortTime: parseScheduleStartMinutes(item.time),
                  })),
                  ...(flowSession?.activities || []).map((activity) => ({
                    kind: "flow" as const,
                    activity,
                    sortTime: isoToMinutesSinceMidnight(activity.startedAt),
                  })),
                ];
                merged.sort((a, b) => a.sortTime - b.sortTime);

                return merged.map((entry, i) => {
                  if (entry.kind === "checklist") {
                    const colors = TYPE_COLORS[entry.item.type] || TYPE_COLORS.routine;
                    return (
                      <div
                        key={`${dayType}-${entry.index}-flow-completed`}
                        className="checklist-item checked"
                        style={{ background: colors.bg, borderLeftColor: colors.accent }}
                      >
                        <div
                          className="checkbox-custom"
                          style={{ borderColor: "transparent", background: colors.accent }}
                        >
                          <svg viewBox="0 0 14 14" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M2 7l3.5 3.5L12 4" />
                          </svg>
                        </div>
                        <div className="item-content">
                          <div className="item-header">
                            <span className="item-icon">{entry.item.icon}</span>
                            <span className="item-label" style={{ color: colors.text }}>{entry.item.label}</span>
                          </div>
                          <div className="item-time">{entry.item.time}</div>
                        </div>
                      </div>
                    );
                  } else {
                    const colors = TYPE_COLORS[entry.activity.category] || TYPE_COLORS.routine;
                    return (
                      <div
                        key={`flow-${i}`}
                        className="flow-activity-item"
                        style={{ background: colors.bg, borderLeftColor: colors.accent }}
                      >
                        <div className="flow-activity-info">
                          <div className="flow-activity-title-row">
                            <span className="flow-activity-name" style={{ color: colors.text }}>
                              {entry.activity.name}
                            </span>
                            <FlowRelationBadge activity={entry.activity} />
                          </div>
                          <span className="flow-activity-time">
                            {formatTime(entry.activity.startedAt)} — {formatTime(entry.activity.loggedAt)}
                          </span>
                        </div>
                        <span className="flow-activity-duration">{formatDuration(entry.activity.durationMs)}</span>
                      </div>
                    );
                  }
                });
              })()}
            </div>
          )}

          {/* Category summary */}
          {Object.keys(categorySummary).length > 0 && (
            <div className="flow-summary">
              <h3>Summary</h3>
              {Object.entries(categorySummary)
                .sort(([, a], [, b]) => b - a)
                .map(([cat, ms]) => {
                  const colors = TYPE_COLORS[cat] || TYPE_COLORS.routine;
                  return (
                      <div key={cat} className="flow-summary-row">
                        <span className="flow-summary-dot" style={{ background: colors.accent }} />
                      <span className="flow-summary-label">{formatFlowCategoryLabel(cat)}</span>
                      <span className="flow-summary-duration">{formatDuration(ms)}</span>
                    </div>
                  );
                })}
              <div className="flow-summary-total">
                Total: {formatDuration(Object.values(categorySummary).reduce((a, b) => a + b, 0))}
              </div>
            </div>
          )}

        </>
      ) : (
        <>
          {/* Progress */}
          <div className="progress-bar-container">
            <div className="progress-label">
              <span className="count">
                {checkedCount} / {totalCount} completed
              </span>
              <span className="pct">{pct}%</span>
            </div>
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{
                  width: `${pct}%`,
                  background: getProgressColor(pct),
                }}
              />
            </div>
          </div>

          {/* Checklist (with inline flow activities when returning from flow) */}
          <div>
            {(() => {
              const flowActivities = checklistOverride && flowSession?.activities?.length
                ? flowSession.activities
                : [];

              if (flowActivities.length === 0) {
                return schedule.map((item, i) => {
                  const colors = TYPE_COLORS[item.type] || TYPE_COLORS.routine;
                  const isChecked = !!checked[i];
                  return (
                    <div
                      key={`${dayType}-${i}`}
                      className={`checklist-item ${isChecked ? "checked" : ""}`}
                      style={{ background: colors.bg, borderLeftColor: colors.accent }}
                      onClick={() => toggleItem(i)}
                    >
                      <div
                        className="checkbox-custom"
                        style={{
                          borderColor: isChecked ? "transparent" : colors.accent,
                          background: isChecked ? colors.accent : "transparent",
                        }}
                      >
                        <svg viewBox="0 0 14 14" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M2 7l3.5 3.5L12 4" />
                        </svg>
                      </div>
                      <div className="item-content">
                        <div className="item-header">
                          <span className="item-icon">{item.icon}</span>
                          <span className="item-label" style={{ color: colors.text }}>{item.label}</span>
                        </div>
                        <div className="item-time">{item.time}</div>
                      </div>
                    </div>
                  );
                });
              }

              // Build merged timeline
              type MergedEntry =
                | { kind: "checklist"; item: ScheduleItem; index: number; sortTime: number }
                | { kind: "flow"; activity: FlowActivity; sortTime: number };

              const merged: MergedEntry[] = [
                ...schedule.map((item, index) => ({
                  kind: "checklist" as const,
                  item,
                  index,
                  sortTime: parseScheduleStartMinutes(item.time),
                })),
                ...flowActivities.map((activity) => ({
                  kind: "flow" as const,
                  activity,
                  sortTime: isoToMinutesSinceMidnight(activity.startedAt),
                })),
              ];
              merged.sort((a, b) => a.sortTime - b.sortTime);

              return merged.map((entry, i) => {
                if (entry.kind === "checklist") {
                  const colors = TYPE_COLORS[entry.item.type] || TYPE_COLORS.routine;
                  const isChecked = !!checked[entry.index];
                  return (
                    <div
                      key={`${dayType}-${entry.index}`}
                      className={`checklist-item ${isChecked ? "checked" : ""}`}
                      style={{ background: colors.bg, borderLeftColor: colors.accent }}
                      onClick={() => toggleItem(entry.index)}
                    >
                      <div
                        className="checkbox-custom"
                        style={{
                          borderColor: isChecked ? "transparent" : colors.accent,
                          background: isChecked ? colors.accent : "transparent",
                        }}
                      >
                        <svg viewBox="0 0 14 14" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M2 7l3.5 3.5L12 4" />
                        </svg>
                      </div>
                      <div className="item-content">
                        <div className="item-header">
                          <span className="item-icon">{entry.item.icon}</span>
                          <span className="item-label" style={{ color: colors.text }}>{entry.item.label}</span>
                        </div>
                        <div className="item-time">{entry.item.time}</div>
                      </div>
                    </div>
                  );
                } else {
                  const colors = TYPE_COLORS[entry.activity.category] || TYPE_COLORS.routine;
                  return (
                    <div
                      key={`flow-${i}`}
                      className="checklist-item checked flow-inline"
                      style={{ background: colors.bg, borderLeftColor: colors.accent }}
                    >
                      <div className="flow-inline-badge">⚡</div>
                      <div className="item-content">
                        <div className="item-header flow-inline-header">
                          <div className="flow-inline-title">
                            <span className="item-label" style={{ color: colors.text }}>
                              {entry.activity.name}
                            </span>
                            <FlowRelationBadge activity={entry.activity} />
                          </div>
                          <span className="flow-inline-duration">{formatDuration(entry.activity.durationMs)}</span>
                        </div>
                        <div className="item-time">
                          {formatTime(entry.activity.startedAt)} — {formatTime(entry.activity.loggedAt)}
                        </div>
                      </div>
                    </div>
                  );
                }
              });
            })()}
          </div>

          {/* Flow summary (shown when returning from flow) */}
          {checklistOverride && Object.keys(categorySummary).length > 0 && (
            <div className="flow-summary">
              <h3>Flow Summary</h3>
              {Object.entries(categorySummary)
                .sort(([, a], [, b]) => b - a)
                .map(([cat, ms]) => {
                  const colors = TYPE_COLORS[cat] || TYPE_COLORS.routine;
                  const catActivities = (flowSession?.activities || []).filter(a => a.category === cat);
                  return (
                    <div key={cat} className="flow-summary-category">
                      <div className="flow-summary-row">
                        <span className="flow-summary-dot" style={{ background: colors.accent }} />
                        <span className="flow-summary-label">{formatFlowCategoryLabel(cat)}</span>
                        <span className="flow-summary-duration">{formatDuration(ms)}</span>
                      </div>
                      {catActivities.map((act, i) => (
                        <div key={i} className="flow-summary-activity">
                          <div className="flow-summary-activity-main">
                            <span className="flow-summary-activity-name">{act.name}</span>
                            <FlowRelationBadge activity={act} />
                          </div>
                          <span className="flow-summary-duration">{formatDuration(act.durationMs)}</span>
                        </div>
                      ))}
                    </div>
                  );
                })}
              <div className="flow-summary-total">
                Total: {formatDuration(Object.values(categorySummary).reduce((a, b) => a + b, 0))}
              </div>
            </div>
          )}
        </>
      )}
      </>}

      {/* History streak */}
      <div className="history-section">
        <h3>Last 14 Days</h3>
        <div className="streak-grid">
          {streakDays.map((day) => {
            let bg = isDark ? "#2a2a2a" : "#f0f0ef";
            if (day.isFlowDay) {
              bg = isDark ? "#6a4fa0" : "#9b7fd4";
            } else if (day.hasData) {
              if (day.pct >= 80) bg = "#6aad5a";
              else if (day.pct >= 50) bg = "#c9a83e";
              else if (day.pct > 0) bg = "#e8943a";
              else bg = isDark ? "#333" : "#e0e0de";
            }
            return (
              <div
                key={day.dateStr}
                className={`streak-cell ${isToday(day.date) ? "today" : ""} ${day.isFlowDay ? "flow-day" : ""}`}
                style={{
                  background: bg,
                  color: day.isFlowDay || day.pct >= 50 ? "#fff" : "#aaa",
                }}
                title={`${day.date.toLocaleDateString("en-US", { month: "short", day: "numeric" })} — ${day.isFlowDay ? "flow mode" : day.hasData ? day.pct + "%" : "no data"}`}
              >
                {day.date.getDate()}
              </div>
            );
          })}
        </div>
        <div style={{ display: "flex", gap: 12, marginTop: 10, fontSize: 10, color: "#aaa" }}>
          <span>⬜ No data</span>
          <span style={{ color: "#e8943a" }}>■ &lt;50%</span>
          <span style={{ color: "#c9a83e" }}>■ 50–79%</span>
          <span style={{ color: "#6aad5a" }}>■ 80%+</span>
          <span style={{ color: "#9b7fd4" }}>■ Flow</span>
        </div>
      </div>

      <div className="export-section">
        <h3>Archive Export</h3>
        <p className="export-description">
          Download every saved checklist as a zip organized by year, month, week,
          and day markdown files.
        </p>
        <button
          type="button"
          className="btn-export"
          onClick={exportAllRecords}
          disabled={isExporting}
        >
          {isExporting ? "Preparing Archive..." : "Export Full Archive (.zip)"}
        </button>
      </div>

      <div className="bottom-nav-section">
        <Link href="/sleep" className="btn-nav">
          View Sleep
        </Link>
        <Link href="/averages" className="btn-nav">
          View Averages
        </Link>
      </div>
    </div>
  );
}

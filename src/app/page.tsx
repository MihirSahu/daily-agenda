"use client";
import { useState, useEffect, useMemo, useRef } from "react";
import { useUser, SignOutButton } from "@clerk/nextjs";
import JSZip from "jszip";
import { useQuery, useMutation, useConvexAuth, useConvex } from "convex/react";
import { api } from "../../convex/_generated/api";

interface ScheduleItem {
  time: string;
  label: string;
  icon: string;
  type: string;
}

interface TypeColor {
  bg: string;
  text: string;
  accent: string;
}

interface ExportChecklistRecord {
  date: string;
  dayType: string;
  checked: Record<string, boolean>;
  updatedAt: string;
}

interface FlowActivity {
  name: string;
  category: string;
  durationMs: number;
  startedAt: string;
  loggedAt: string;
}

interface ExportFlowRecord {
  date: string;
  activities: FlowActivity[];
  activatedAt: string;
  updatedAt: string;
}

const FLOW_CATEGORIES = [
  { key: "work", label: "Work", icon: "💼" },
  { key: "fitness", label: "Fitness", icon: "💪" },
  { key: "meals", label: "Meals", icon: "🍽️" },
  { key: "projects", label: "Projects", icon: "🛠️" },
  { key: "growth", label: "Growth", icon: "📚" },
  { key: "routine", label: "Routine", icon: "☀️" },
  { key: "transit", label: "Transit", icon: "🚗" },
  { key: "free", label: "Free", icon: "✨" },
];

const WEEKDAY_GYM: ScheduleItem[] = [
  { time: "7:00–7:10 AM", label: "Wake Up", icon: "☀️", type: "routine" },
  { time: "7:10–8:10 AM", label: "Workout", icon: "💪", type: "fitness" },
  { time: "8:10–8:40 AM", label: "Get Ready", icon: "🚿", type: "routine" },
  { time: "8:40–9:15 AM", label: "Breakfast", icon: "🍳", type: "meals" },
  { time: "9:15–9:30 AM", label: "Buffer / Light Reading", icon: "📖", type: "growth" },
  { time: "9:30–9:45 AM", label: "Commute to Work", icon: "🚗", type: "transit" },
  { time: "10:00 AM–6:00 PM", label: "Work", icon: "💼", type: "work" },
  { time: "6:00–6:15 PM", label: "Commute Home", icon: "🚗", type: "transit" },
  { time: "6:15–6:30 PM", label: "Decompress", icon: "🧘", type: "routine" },
  { time: "6:30–7:00 PM", label: "Reheat + Eat Dinner", icon: "🍽️", type: "meals" },
  { time: "7:00–10:15 PM", label: "Personal Projects", icon: "🛠️", type: "projects" },
  { time: "10:15–10:40 PM", label: "Reading", icon: "📚", type: "growth" },
  { time: "10:40–11:00 PM", label: "Night Routine", icon: "🪥", type: "routine" },
];

const WEEKDAY_BOULDER: ScheduleItem[] = [
  { time: "7:00–7:20 AM", label: "Wake Up + Get Ready", icon: "☀️", type: "routine" },
  { time: "7:20–8:30 AM", label: "Personal Projects (AM)", icon: "🛠️", type: "projects" },
  { time: "8:30–9:00 AM", label: "Breakfast", icon: "🍳", type: "meals" },
  { time: "9:00–9:30 AM", label: "Reading", icon: "📖", type: "growth" },
  { time: "9:30–9:45 AM", label: "Commute to Work", icon: "🚗", type: "transit" },
  { time: "10:00 AM–6:00 PM", label: "Work", icon: "💼", type: "work" },
  { time: "6:00–6:15 PM", label: "Commute Home", icon: "🚗", type: "transit" },
  { time: "6:15–6:30 PM", label: "Change + Light Snack", icon: "🧘", type: "routine" },
  { time: "6:30–7:00 PM", label: "Commute to Gym", icon: "🚗", type: "transit" },
  { time: "7:00–8:00 PM", label: "Bouldering", icon: "🧗", type: "fitness" },
  { time: "8:00–8:30 PM", label: "Commute Home", icon: "🚗", type: "transit" },
  { time: "8:30–9:00 PM", label: "Shower + Reheat + Eat", icon: "🍽️", type: "meals" },
  { time: "9:00–10:15 PM", label: "Personal Projects (PM)", icon: "🛠️", type: "projects" },
  { time: "10:15–10:40 PM", label: "Reading", icon: "📚", type: "growth" },
  { time: "10:40–11:00 PM", label: "Night Routine", icon: "🪥", type: "routine" },
];

const WEEKEND: ScheduleItem[] = [
  { time: "7:00–7:15 AM", label: "Wake Up", icon: "☀️", type: "routine" },
  { time: "7:15–8:15 AM", label: "Workout", icon: "💪", type: "fitness" },
  { time: "8:15–8:45 AM", label: "Get Ready", icon: "🚿", type: "routine" },
  { time: "8:45–9:30 AM", label: "Breakfast", icon: "🍳", type: "meals" },
  { time: "9:30–10:00 AM", label: "Reading", icon: "📚", type: "growth" },
  { time: "10:00 AM–1:00 PM", label: "Personal Projects", icon: "🛠️", type: "projects" },
  { time: "1:00–2:00 PM", label: "Meal Prep + Lunch", icon: "🔪", type: "meals" },
  { time: "2:00–6:00 PM", label: "Free Time", icon: "✨", type: "free" },
  { time: "6:00–6:15 PM", label: "Reading", icon: "📖", type: "growth" },
  { time: "6:15–6:45 PM", label: "Eat Dinner", icon: "🍽️", type: "meals" },
  { time: "6:45–10:30 PM", label: "Free Time", icon: "🎮", type: "free" },
  { time: "10:30–10:45 PM", label: "Reading", icon: "📚", type: "growth" },
  { time: "10:45–11:00 PM", label: "Night Routine", icon: "🪥", type: "routine" },
];

const SCHEDULES: Record<string, { data: ScheduleItem[]; label: string; sub: string }> = {
  gym: { data: WEEKDAY_GYM, label: "Gym Day", sub: "2–3x/wk" },
  boulder: { data: WEEKDAY_BOULDER, label: "Boulder Day", sub: "2–3x/wk" },
  weekend: { data: WEEKEND, label: "Weekend", sub: "Sat–Sun" },
};

const LIGHT_TYPE_COLORS: Record<string, TypeColor> = {
  routine: { bg: "#f0f0ef", text: "#6b6b6b", accent: "#a0a0a0" },
  fitness: { bg: "#fef3e2", text: "#b5651d", accent: "#e8943a" },
  meals: { bg: "#f0f7ee", text: "#4a7c3f", accent: "#6aad5a" },
  work: { bg: "#eef2f9", text: "#3d5a99", accent: "#5b7ec2" },
  transit: { bg: "#f5f0f8", text: "#7b6b8a", accent: "#9d8aaf" },
  projects: { bg: "#fff8e6", text: "#9a7b2d", accent: "#c9a83e" },
  growth: { bg: "#eef8f8", text: "#3a7d7d", accent: "#5aadad" },
  sleep: { bg: "#eeeef5", text: "#5555a0", accent: "#7777c2" },
  free: { bg: "#fdf0f4", text: "#a05070", accent: "#d06a90" },
};

const DARK_TYPE_COLORS: Record<string, TypeColor> = {
  routine: { bg: "#2a2a28", text: "#b0b0b0", accent: "#777" },
  fitness: { bg: "#2e2418", text: "#e8a85a", accent: "#c97a2a" },
  meals: { bg: "#1c2e1a", text: "#7cc06f", accent: "#5a9a4f" },
  work: { bg: "#1a2240", text: "#8eaadd", accent: "#5b7ec2" },
  transit: { bg: "#261e30", text: "#b8a0cc", accent: "#8e75a8" },
  projects: { bg: "#2e2a15", text: "#ddbf55", accent: "#b89830" },
  growth: { bg: "#1a2e2e", text: "#6fc0c0", accent: "#4a9999" },
  sleep: { bg: "#1e1e30", text: "#9999d0", accent: "#6666aa" },
  free: { bg: "#301a22", text: "#d88aa5", accent: "#b85a78" },
};

function displayDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

function displayLongDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getLocalDayEndIso(date: Date): string {
  const dayEnd = new Date(date);
  dayEnd.setDate(dayEnd.getDate() + 1);
  dayEnd.setHours(0, 0, 0, 0);
  return dayEnd.toISOString();
}

function parseDateKey(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function isToday(date: Date): boolean {
  const today = new Date();
  return formatLocalDate(date) === formatLocalDate(today);
}

function getDefaultDayType(date: Date): string {
  const day = date.getDay();
  if (day === 0 || day === 6) return "weekend";
  if (day === 2 || day === 4) return "boulder";
  return "gym";
}

function formatElapsed(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (hrs > 0) return `${hrs}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

function formatDuration(ms: number): string {
  const totalMin = Math.round(ms / 60000);
  if (totalMin < 60) return `${totalMin}m`;
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

function formatTime(isoStr: string): string {
  const d = new Date(isoStr);
  return d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function parseScheduleStartMinutes(timeStr: string): number {
  const startPart = timeStr.split("–")[0].trim();
  const isPM = /PM/i.test(timeStr.split("–")[0]) || (/PM/i.test(timeStr) && !/AM/i.test(timeStr.split("–")[0]));
  const isAM = /AM/i.test(timeStr.split("–")[0]) || (/AM/i.test(timeStr) && !/PM/i.test(timeStr.split("–")[0]));
  const cleaned = startPart.replace(/\s*(AM|PM)/i, "");
  const [h, m] = cleaned.split(":").map(Number);
  let hours = h;
  if (isPM && h !== 12) hours += 12;
  if (isAM && h === 12) hours = 0;
  return hours * 60 + (m || 0);
}

function isoToMinutesSinceMidnight(isoStr: string): number {
  const d = new Date(isoStr);
  return d.getHours() * 60 + d.getMinutes();
}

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
        `| ${formatTime(activity.startedAt)} | ${activity.name} | ${activity.category} | ${formatDuration(activity.durationMs)} |`
    );

    const summaryLines = Object.entries(categorySums)
      .sort(([, a], [, b]) => b - a)
      .map(([category, ms]) => `- ${category}: ${formatDuration(ms)}`);

    lines.push("## Flow Activity Log");
    lines.push("| Time | Activity | Category | Duration |");
    lines.push("|------|----------|----------|----------|");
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

function getMonthFolder(date: Date): string {
  return String(date.getMonth() + 1).padStart(2, "0");
}

function getWeekFolder(date: Date): string {
  const weekDate = new Date(date);
  weekDate.setHours(0, 0, 0, 0);
  weekDate.setDate(weekDate.getDate() + 3 - ((weekDate.getDay() + 6) % 7));

  const weekOne = new Date(weekDate.getFullYear(), 0, 4);
  const weekNumber =
    1 +
    Math.round(
      ((weekDate.getTime() - weekOne.getTime()) / 86400000 -
        3 +
        ((weekOne.getDay() + 6) % 7)) /
        7
    );

  return String(weekNumber).padStart(2, "0");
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

export default function HomePage() {
  const { user, isLoaded: isUserLoaded } = useUser();
  const { isAuthenticated, isLoading: isConvexLoading } = useConvexAuth();
  const convex = useConvex();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [dayType, setDayType] = useState(getDefaultDayType(new Date()));
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [isDark, setIsDark] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [flowActivityName, setFlowActivityName] = useState("");
  const [flowActivityCategory, setFlowActivityCategory] = useState("work");
  const [showLogForm, setShowLogForm] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [showAddPreset, setShowAddPreset] = useState(false);
  const [newPresetName, setNewPresetName] = useState("");
  const [newPresetIcon, setNewPresetIcon] = useState("⚡");
  const [newPresetCategory, setNewPresetCategory] = useState("work");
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
  const customPresets = useQuery(
    api.activityPresets.list,
    isAuthenticated ? {} : "skip"
  );
  const createPreset = useMutation(api.activityPresets.create);
  const removePreset = useMutation(api.activityPresets.remove);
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
    const stored = localStorage.getItem("theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const dark = stored ? stored === "dark" : prefersDark;
    setIsDark(dark);
    document.documentElement.classList.toggle("dark", dark);
  }, []);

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

  async function handleLogActivity() {
    if (!flowActivityName.trim()) return;
    await logFlowActivity({
      date: dateStr,
      name: flowActivityName.trim(),
      category: flowActivityCategory,
    });
    setFlowActivityName("");
    setFlowActivityCategory("work");
    setShowLogForm(false);
  }

  function toggleTheme() {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  }

  const TYPE_COLORS = isDark ? DARK_TYPE_COLORS : LIGHT_TYPE_COLORS;
  const scheduleMeta = SCHEDULES[dayType] || SCHEDULES.gym;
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
      setDayType(checklist.dayType || getDefaultDayType(currentDate));
      setChecked((checklist.checked as Record<string, boolean>) || {});
    } else {
      setDayType(getDefaultDayType(currentDate));
      setChecked({});
    }
  }, [checklist, currentDate]);

  function toggleItem(index: number) {
    const newChecked = { ...checked, [index]: !checked[index] };
    setChecked(newChecked);
    saveChecklist({ date: dateStr, dayType, checked: newChecked });
  }

  function changeDayType(type: string) {
    setDayType(type);
    setChecked({});
    saveChecklist({ date: dateStr, dayType: type, checked: {} });
  }

  function navigateDate(offset: number) {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() + offset);
    setCurrentDate(newDate);
    setDayType(getDefaultDayType(newDate));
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
        const recordSchedule = checklistRecord
          ? SCHEDULES[checklistRecord.dayType] || {
              data: [],
              label: checklistRecord.dayType,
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
      const total = SCHEDULES[entry.dayType]?.data?.length || 1;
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
          {displayDate(currentDate)}
          {isToday(currentDate) && <span className="today-badge">TODAY</span>}
        </div>
        <button onClick={() => navigateDate(1)}>›</button>
      </div>

      {flowSessionLoading && viewingToday ? null : <>
      {/* Day type toggle (hidden in flow mode) */}
      {!isFlowMode && (
        <div className="day-type-toggle">
          {Object.entries(SCHEDULES).map(([key, val]) => (
            <button
              key={key}
              className={`day-type-btn ${dayType === key ? "active" : ""}`}
              onClick={() => changeDayType(key)}
            >
              {val.label}
            </button>
          ))}
        </div>
      )}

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
                      onChange={(e) => setFlowActivityName(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleLogActivity()}
                      autoFocus
                    />
                    <div className="flow-preset-section">
                      <div className="flow-preset-label">Quick add</div>
                      <div className="flow-preset-pills">
                        {Array.from(
                          new Map(
                            (SCHEDULES[dayType]?.data || []).map((item) => [item.label, item])
                          ).values()
                        ).map((item) => (
                          <button
                            key={`schedule-${item.label}`}
                            className={`flow-preset-pill${flowActivityName === item.label ? " active" : ""}`}
                            style={{
                              background: flowActivityName === item.label
                                ? TYPE_COLORS[item.type]?.accent
                                : TYPE_COLORS[item.type]?.bg,
                              color: flowActivityName === item.label
                                ? "#fff"
                                : TYPE_COLORS[item.type]?.text,
                            }}
                            onClick={() => {
                              if (flowActivityName === item.label) {
                                setFlowActivityName("");
                                setFlowActivityCategory("work");
                              } else {
                                setFlowActivityName(item.label);
                                setFlowActivityCategory(item.type);
                              }
                            }}
                          >
                            {item.icon} {item.label}
                          </button>
                        ))}
                        {(customPresets || []).map((preset) => (
                          <button
                            key={`custom-${preset._id}`}
                            className={`flow-preset-pill custom${flowActivityName === preset.name ? " active" : ""}`}
                            style={{
                              background: flowActivityName === preset.name
                                ? TYPE_COLORS[preset.category]?.accent
                                : TYPE_COLORS[preset.category]?.bg,
                              color: flowActivityName === preset.name
                                ? "#fff"
                                : TYPE_COLORS[preset.category]?.text,
                            }}
                            onClick={() => {
                              if (flowActivityName === preset.name) {
                                setFlowActivityName("");
                                setFlowActivityCategory("work");
                              } else {
                                setFlowActivityName(preset.name);
                                setFlowActivityCategory(preset.category);
                              }
                            }}
                          >
                            {preset.icon} {preset.name}
                            <span
                              className="flow-preset-remove"
                              onClick={(e) => {
                                e.stopPropagation();
                                removePreset({ id: preset._id });
                              }}
                            >
                              ×
                            </span>
                          </button>
                        ))}
                        {!showAddPreset ? (
                          <button
                            className="flow-preset-pill add-preset"
                            onClick={() => setShowAddPreset(true)}
                          >
                            + Custom
                          </button>
                        ) : (
                          <div className="flow-add-preset-form">
                            <input
                              className="flow-preset-input"
                              type="text"
                              placeholder="Name"
                              value={newPresetName}
                              onChange={(e) => setNewPresetName(e.target.value)}
                              autoFocus
                            />
                            <input
                              className="flow-preset-input icon"
                              type="text"
                              placeholder="Icon"
                              value={newPresetIcon}
                              onChange={(e) => setNewPresetIcon(e.target.value)}
                              style={{ width: "3rem", textAlign: "center" }}
                            />
                            <select
                              className="flow-preset-select"
                              value={newPresetCategory}
                              onChange={(e) => setNewPresetCategory(e.target.value)}
                            >
                              {FLOW_CATEGORIES.map((cat) => (
                                <option key={cat.key} value={cat.key}>
                                  {cat.icon} {cat.label}
                                </option>
                              ))}
                            </select>
                            <button
                              className="btn-flow-save"
                              disabled={!newPresetName.trim()}
                              onClick={async () => {
                                await createPreset({
                                  name: newPresetName.trim(),
                                  icon: newPresetIcon,
                                  category: newPresetCategory,
                                });
                                setNewPresetName("");
                                setNewPresetIcon("⚡");
                                setNewPresetCategory("work");
                                setShowAddPreset(false);
                              }}
                            >
                              Add
                            </button>
                            <button
                              className="btn-flow-cancel"
                              onClick={() => setShowAddPreset(false)}
                            >
                              ✕
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flow-category-pills">
                      {FLOW_CATEGORIES.map((cat) => (
                        <button
                          key={cat.key}
                          className={`flow-category-pill ${flowActivityCategory === cat.key ? "active" : ""}`}
                          style={{
                            background: flowActivityCategory === cat.key
                              ? TYPE_COLORS[cat.key]?.accent
                              : TYPE_COLORS[cat.key]?.bg,
                            color: flowActivityCategory === cat.key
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
                      <button className="btn-flow-cancel" onClick={() => { setShowLogForm(false); setFlowActivityName(""); }}>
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
                          <span className="flow-activity-name" style={{ color: colors.text }}>
                            {entry.activity.name}
                          </span>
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
                      <span className="flow-summary-label">{cat}</span>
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
                        <div className="item-header">
                          <span className="item-label" style={{ color: colors.text }}>
                            {entry.activity.name}
                          </span>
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
                        <span className="flow-summary-label">{cat}</span>
                        <span className="flow-summary-duration">{formatDuration(ms)}</span>
                      </div>
                      {catActivities.map((act, i) => (
                        <div key={i} className="flow-summary-activity">
                          <span className="flow-summary-activity-name">{act.name}</span>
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
    </div>
  );
}

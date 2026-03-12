"use client";
import { useState, useEffect } from "react";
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

const WEEKDAY_GYM: ScheduleItem[] = [
  { time: "7:00–7:10 AM", label: "Wake Up + Hydrate", icon: "☀️", type: "routine" },
  { time: "7:10–8:10 AM", label: "Workout", icon: "💪", type: "fitness" },
  { time: "8:10–8:40 AM", label: "Shower + Get Ready", icon: "🚿", type: "routine" },
  { time: "8:40–9:15 AM", label: "Breakfast + Coffee", icon: "🍳", type: "meals" },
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
  { time: "8:30–9:00 AM", label: "Breakfast + Coffee", icon: "🍳", type: "meals" },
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
  { time: "7:00–7:15 AM", label: "Wake Up + Hydrate", icon: "☀️", type: "routine" },
  { time: "7:15–8:15 AM", label: "Workout", icon: "💪", type: "fitness" },
  { time: "8:15–8:45 AM", label: "Shower + Get Ready", icon: "🚿", type: "routine" },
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

function formatDate(date: Date): string {
  return date.toISOString().split("T")[0];
}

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

function parseDateKey(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function isToday(date: Date): boolean {
  const today = new Date();
  return formatDate(date) === formatDate(today);
}

function getDefaultDayType(date: Date): string {
  const day = date.getDay();
  if (day === 0 || day === 6) return "weekend";
  if (day === 2 || day === 4) return "boulder";
  return "gym";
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

function buildMarkdownExport(
  date: Date,
  scheduleLabel: string,
  schedule: ScheduleItem[],
  checked: Record<string, boolean>
): string {
  const completedCount = schedule.filter((_, index) => !!checked[index]).length;
  const totalCount = schedule.length;
  const completionPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const checklistLines = schedule.map(
    (item, index) => `- [${checked[index] ? "x" : " "}] ${item.time} | ${item.label}`
  );

  return [
    `# ${displayLongDate(date)}`,
    "",
    `- Schedule: ${scheduleLabel}`,
    `- Completion: ${completionPct}% (${completedCount}/${totalCount})`,
    "",
    "## Checklist",
    ...checklistLines,
    "",
    "## Notes",
    "",
  ].join("\n");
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

  const dateStr = formatDate(currentDate);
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

      if (records.length === 0) {
        window.alert("No saved records to export yet.");
        return;
      }

      const confirmed = window.confirm(
        `Export ${records.length} daily records as a zip archive?`
      );
      if (!confirmed) return;

      const zip = new JSZip();

      for (const record of records) {
        const recordDate = parseDateKey(record.date);
        const recordSchedule = SCHEDULES[record.dayType] || {
          data: [],
          label: record.dayType,
          sub: "",
        };
        const markdown = buildMarkdownExport(
          recordDate,
          recordSchedule.label,
          recordSchedule.data,
          record.checked || {}
        );
        const zipPath = [
          String(recordDate.getFullYear()),
          getMonthFolder(recordDate),
          getWeekFolder(recordDate),
          `${record.date}.md`,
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
  const streakDays = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const ds = formatDate(d);
    const entry = historyData[ds];
    let completionPct = 0;
    if (entry && entry.checked) {
      const total = SCHEDULES[entry.dayType]?.data?.length || 1;
      const done = Object.values(entry.checked).filter(Boolean).length;
      completionPct = Math.round((done / total) * 100);
    }
    streakDays.push({ date: d, dateStr: ds, pct: completionPct, hasData: !!entry });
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

      {/* Day type toggle */}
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

      {/* Checklist */}
      <div>
        {schedule.map((item, i) => {
          const colors = TYPE_COLORS[item.type] || TYPE_COLORS.routine;
          const isChecked = !!checked[i];

          return (
            <div
              key={`${dayType}-${i}`}
              className={`checklist-item ${isChecked ? "checked" : ""}`}
              style={{
                background: colors.bg,
                borderLeftColor: colors.accent,
              }}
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
                  <span className="item-label" style={{ color: colors.text }}>
                    {item.label}
                  </span>
                </div>
                <div className="item-time">{item.time}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* History streak */}
      <div className="history-section">
        <h3>Last 14 Days</h3>
        <div className="streak-grid">
          {streakDays.map((day) => {
            let bg = isDark ? "#2a2a2a" : "#f0f0ef";
            if (day.hasData) {
              if (day.pct >= 80) bg = "#6aad5a";
              else if (day.pct >= 50) bg = "#c9a83e";
              else if (day.pct > 0) bg = "#e8943a";
              else bg = isDark ? "#333" : "#e0e0de";
            }
            return (
              <div
                key={day.dateStr}
                className={`streak-cell ${isToday(day.date) ? "today" : ""}`}
                style={{
                  background: bg,
                  color: day.pct >= 50 ? "#fff" : "#aaa",
                }}
                title={`${day.date.toLocaleDateString("en-US", { month: "short", day: "numeric" })} — ${day.hasData ? day.pct + "%" : "no data"}`}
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

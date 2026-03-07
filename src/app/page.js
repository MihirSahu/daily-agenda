"use client";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";

const WEEKDAY_GYM = [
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

const WEEKDAY_BOULDER = [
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

const WEEKEND = [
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

const SCHEDULES = {
  gym: { data: WEEKDAY_GYM, label: "Gym Day", sub: "2–3x/wk" },
  boulder: { data: WEEKDAY_BOULDER, label: "Boulder Day", sub: "2–3x/wk" },
  weekend: { data: WEEKEND, label: "Weekend", sub: "Sat–Sun" },
};

const TYPE_COLORS = {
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

function formatDate(date) {
  return date.toISOString().split("T")[0];
}

function displayDate(date) {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

function isToday(date) {
  const today = new Date();
  return formatDate(date) === formatDate(today);
}

function getDefaultDayType(date) {
  const day = date.getDay();
  if (day === 0 || day === 6) return "weekend";
  return "gym";
}

function getProgressColor(pct) {
  if (pct >= 80) return "#4a7c3f";
  if (pct >= 50) return "#c9a83e";
  if (pct >= 25) return "#e8943a";
  return "#a0a0a0";
}

export default function HomePage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [currentDate, setCurrentDate] = useState(new Date());
  const [dayType, setDayType] = useState(getDefaultDayType(new Date()));
  const [checked, setChecked] = useState({});
  const [history, setHistory] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const dateStr = formatDate(currentDate);
  const schedule = SCHEDULES[dayType].data;
  const checkedCount = Object.values(checked).filter(Boolean).length;
  const totalCount = schedule.length;
  const pct = totalCount > 0 ? Math.round((checkedCount / totalCount) * 100) : 0;

  // Check auth
  useEffect(() => {
    fetch("/api/auth")
      .then((r) => r.json())
      .then((d) => {
        if (d.authenticated) setUser(d.username);
        else router.push("/login");
      })
      .catch(() => router.push("/login"))
      .finally(() => setLoading(false));
  }, [router]);

  // Load checklist for date
  const loadChecklist = useCallback(async (date) => {
    try {
      const res = await fetch(`/api/checklist?date=${formatDate(date)}`);
      const data = await res.json();
      if (data.checklist) {
        setDayType(data.checklist.dayType || getDefaultDayType(date));
        setChecked(data.checklist.checked || {});
      } else {
        setDayType(getDefaultDayType(date));
        setChecked({});
      }
    } catch {
      setChecked({});
    }
  }, []);

  // Load history
  const loadHistory = useCallback(async () => {
    try {
      const res = await fetch("/api/history?days=14");
      const data = await res.json();
      setHistory(data.history || {});
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadChecklist(currentDate);
      loadHistory();
    }
  }, [user, currentDate, loadChecklist, loadHistory]);

  // Save checklist
  async function saveChecklist(newChecked, newDayType) {
    setSaving(true);
    try {
      await fetch("/api/checklist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: dateStr,
          dayType: newDayType || dayType,
          checked: newChecked,
        }),
      });
      loadHistory();
    } catch {
      // ignore
    } finally {
      setSaving(false);
    }
  }

  function toggleItem(index) {
    const newChecked = { ...checked, [index]: !checked[index] };
    setChecked(newChecked);
    saveChecklist(newChecked);
  }

  function changeDayType(type) {
    setDayType(type);
    setChecked({});
    saveChecklist({}, type);
  }

  function navigateDate(offset) {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() + offset);
    setCurrentDate(newDate);
  }

  async function handleLogout() {
    await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    router.push("/login");
    router.refresh();
  }

  if (loading) return <div className="loading">Loading...</div>;
  if (!user) return null;

  // Build streak data for last 14 days
  const streakDays = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const ds = formatDate(d);
    const entry = history[ds];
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
          <div className="subtitle">Hey {user} — check off your day</div>
        </div>
        <button className="btn-logout" onClick={handleLogout}>
          Log out
        </button>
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
            let bg = "#f0f0ef";
            if (day.hasData) {
              if (day.pct >= 80) bg = "#6aad5a";
              else if (day.pct >= 50) bg = "#c9a83e";
              else if (day.pct > 0) bg = "#e8943a";
              else bg = "#e0e0de";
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

      {/* Saving indicator */}
      {saving && (
        <div style={{
          position: "fixed",
          bottom: 20,
          right: 20,
          background: "#2a2a2a",
          color: "#fafaf8",
          padding: "8px 16px",
          borderRadius: 8,
          fontSize: 12,
          fontFamily: "IBM Plex Mono, monospace",
        }}>
          Saving...
        </div>
      )}
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";

/* ─── Theme hook (inlined from src/hooks/useTheme.ts) ──────────────────── */
function useTheme() {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const nextThemeIsDark = stored ? stored === "dark" : prefersDark;
    setIsDark(nextThemeIsDark);
    document.documentElement.classList.toggle("dark", nextThemeIsDark);
  }, []);

  function toggleTheme() {
    setIsDark((cur) => {
      const next = !cur;
      document.documentElement.classList.toggle("dark", next);
      localStorage.setItem("theme", next ? "dark" : "light");
      return next;
    });
  }

  return { isDark, toggleTheme };
}

/* ─── Type color maps (from LIGHT_TYPE_COLORS in agendaData.ts) ────────── */
const TYPE_BG: Record<string, string> = {
  routine: "#f0f0ef",
  fitness: "#fef3e2",
  meals: "#f0f7ee",
  work: "#eef2f9",
  transit: "#f5f0f8",
  projects: "#fff8e6",
  growth: "#eef8f8",
  free: "#fdf0f4",
  multiselect: "#f3effb",
};

const TYPE_TEXT: Record<string, string> = {
  routine: "#6b6b6b",
  fitness: "#b5651d",
  meals: "#4a7c3f",
  work: "#3d5a99",
  transit: "#7b6b8a",
  projects: "#9a7b2d",
  growth: "#3a7d7d",
  free: "#a05070",
  multiselect: "#6c53a5",
};

const TYPE_ACCENT: Record<string, string> = {
  routine: "#a0a0a0",
  fitness: "#e8943a",
  meals: "#6aad5a",
  work: "#5b7ec2",
  transit: "#9d8aaf",
  projects: "#c9a83e",
  growth: "#5aadad",
  free: "#d06a90",
  multiselect: "#8e71cc",
};

/* ─── Checklist mockup data ─────────────────────────────────────────────── */
const CHECKLIST_ITEMS = [
  { icon: "☀️", label: "Wake Up", time: "7:00–7:10 AM", type: "routine", checked: true },
  { icon: "🪥", label: "Brush", time: "7:10–7:20 AM", type: "routine", checked: true },
  { icon: "💪", label: "Workout", time: "7:20–8:20 AM", type: "fitness", checked: true },
  { icon: "🚿", label: "Get Ready", time: "8:20–8:50 AM", type: "routine", checked: true },
  { icon: "🍳", label: "Breakfast", time: "8:50–9:15 AM", type: "meals", checked: true },
  { icon: "🚗", label: "Commute", time: "9:15–9:30 AM", type: "transit", checked: false },
  { icon: "💼", label: "Work", time: "9:30 AM–5:30 PM", type: "work", checked: false },
] as const;

// 14-day streak cells: 0=no data, 1=orange(<50%), 2=yellow(50-79%), 3=green(80%+), 4=purple(flow)
const STREAK_LEVELS = [0, 0, 1, 2, 4, 3, 3, 2, 3, 3, 3, 2, 3, 3] as const;
const STREAK_COLORS: Record<number, string> = {
  0: "#f0f0ef",
  1: "#e8943a",
  2: "#c9a83e",
  3: "#6aad5a",
  4: "#9b7fd4",
};

/* ─── Flow mockup data ──────────────────────────────────────────────────── */
const FLOW_CATEGORIES = [
  { key: "work", icon: "💼", label: "Work", active: true },
  { key: "fitness", icon: "💪", label: "Fitness", active: false },
  { key: "meals", icon: "🍽️", label: "Meals", active: false },
  { key: "projects", icon: "🛠️", label: "Projects", active: false },
  { key: "growth", icon: "📚", label: "Growth", active: false },
  { key: "routine", icon: "☀️", label: "Routine", active: false },
  { key: "transit", icon: "🚗", label: "Transit", active: false },
  { key: "free", icon: "✨", label: "Free", active: false },
] as const;

const FLOW_ACTIVITIES = [
  { name: "Workout", category: "fitness", timeRange: "7:20–8:18 AM", duration: "58m" },
  { name: "Breakfast", category: "meals", timeRange: "8:50–9:12 AM", duration: "22m" },
  { name: "Commute", category: "transit", timeRange: "9:12–9:30 AM", duration: "18m" },
] as const;

/* ─── Sleep mockup data ─────────────────────────────────────────────────── */
// 26 columns × 7 rows = 182 cells; grid-auto-flow: column fills col-by-col
// Values: 0=empty, 1=low(<6h), 2=ok(6-7h), 3=good(7-8h), 4=great(>8h)
const SLEEP_CELLS = [
  // col 1          col 2          col 3          col 4          col 5
  0, 2, 3, 3, 2, 3, 0,   2, 3, 3, 2, 3, 3, 2,   3, 2, 3, 3, 1, 2, 3,   3, 3, 2, 3, 2, 3, 3,   2, 3, 3, 2, 3, 2, 1,
  // col 6          col 7          col 8          col 9          col 10
  3, 2, 3, 3, 2, 3, 3,   2, 3, 4, 3, 2, 3, 2,   1, 3, 3, 2, 3, 3, 2,   3, 2, 3, 3, 3, 2, 3,   2, 3, 3, 2, 4, 3, 3,
  // col 11         col 12         col 13         col 14         col 15
  2, 3, 2, 3, 3, 2, 3,   3, 2, 3, 3, 2, 3, 3,   2, 4, 3, 3, 2, 3, 2,   3, 3, 2, 3, 3, 2, 3,   1, 2, 3, 2, 3, 3, 2,
  // col 16         col 17         col 18         col 19         col 20
  3, 3, 2, 3, 2, 3, 3,   2, 3, 3, 1, 3, 2, 3,   3, 2, 3, 3, 2, 3, 3,   2, 3, 2, 3, 3, 4, 2,   3, 3, 2, 3, 3, 2, 3,
  // col 21         col 22         col 23         col 24         col 25         col 26
  2, 3, 3, 2, 3, 2, 3,   3, 2, 3, 3, 2, 3, 2,   3, 3, 2, 3, 1, 3, 3,   2, 3, 3, 2, 3, 3, 2,   3, 2, 3, 3, 2, 3, 3,   2, 4, 3, 3, 2, 3, 3,
] as const;

const SLEEP_COLORS: Record<number, string> = {
  0: "#f0f0ef",
  1: "#b3d1f0",
  2: "#5b9bd5",
  3: "#2a6db5",
  4: "#1a4a8a",
};

/* ─── Tech stack ────────────────────────────────────────────────────────── */
const TECH_ITEMS = [
  { icon: "▲", label: "Next.js 15" },
  { icon: "⚡", label: "Convex" },
  { icon: "🔐", label: "Clerk" },
  { icon: "🍎", label: "Apple Health" },
  { icon: "📝", label: "TypeScript" },
  { icon: "🎨", label: "CSS Variables" },
];

/* ─── SVG checkmark ─────────────────────────────────────────────────────── */
function Checkmark() {
  return (
    <svg width="8" height="8" viewBox="0 0 14 14" fill="none" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 7l3.5 3.5L12 4" />
    </svg>
  );
}

/* ─── Checklist feature card ────────────────────────────────────────────── */
function ChecklistCard() {
  return (
    <div className="feature-card">
      <div className="feature-card-body">
        <span className="feature-card-icon">✅</span>
        <div className="feature-card-title">Daily Checklists</div>
        <p className="feature-card-desc">
          Three schedule templates — Gym Day, Boulder Day, Weekend. Check off activities as you go with a live progress bar and 14-day streak view.
        </p>
      </div>

      <div className="feature-mockup">
        {/* Header */}
        <div className="mockup-header">
          <span className="mockup-header-title">Gym Day</span>
          <span className="mockup-header-sub">Mon, Apr 13</span>
        </div>

        {/* Progress bar */}
        <div className="mockup-progress-bar">
          <div className="mockup-progress-label">
            <span>5 / 7 completed</span>
            <span>71%</span>
          </div>
          <div className="mockup-progress-track">
            <div className="mockup-progress-fill" style={{ width: "71%" }} />
          </div>
        </div>

        {/* Checklist items */}
        {CHECKLIST_ITEMS.map((item) => (
          <div
            key={item.label}
            className="mockup-item"
            style={{
              background: TYPE_BG[item.type],
              borderLeftColor: TYPE_ACCENT[item.type],
              opacity: item.checked ? 0.58 : 1,
            }}
          >
            <div
              className="mockup-checkbox"
              style={{
                borderColor: item.checked ? "transparent" : TYPE_ACCENT[item.type],
                background: item.checked ? TYPE_ACCENT[item.type] : "transparent",
              }}
            >
              {item.checked && <Checkmark />}
            </div>
            <div className="mockup-item-text">
              <div
                className="mockup-item-label"
                style={{
                  color: TYPE_TEXT[item.type],
                  textDecoration: item.checked ? "line-through" : "none",
                }}
              >
                {item.icon} {item.label}
              </div>
              <div className="mockup-item-time">{item.time}</div>
            </div>
          </div>
        ))}

        {/* 14-day streak */}
        <div className="mockup-streak-row">
          <div className="mockup-streak-label">Last 14 days</div>
          <div className="mockup-streak-cells">
            {STREAK_LEVELS.map((level, i) => {
              const isToday = i === STREAK_LEVELS.length - 1;
              return (
                <div
                  key={i}
                  className="mockup-streak-cell"
                  style={{
                    background: STREAK_COLORS[level],
                    outline: isToday ? "2px solid #2a2a2a" : "none",
                    outlineOffset: "-1px",
                  }}
                />
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Flow feature card ─────────────────────────────────────────────────── */
function FlowCard() {
  return (
    <div className="feature-card">
      <div className="feature-card-body">
        <span className="feature-card-icon">⏱️</span>
        <div className="feature-card-title">Flow Tracking</div>
        <p className="feature-card-desc">
          Timer-based activity logging with 8 categories, quick-add presets, and a real-time stopwatch. Combine activities as simultaneous or sequential.
        </p>
      </div>

      <div className="feature-mockup">
        {/* Stopwatch */}
        <div className="mockup-flow-stopwatch">
          <div className="mockup-flow-time">00:23:17</div>
          <div className="mockup-flow-sublabel">current activity</div>
          <div>
            <button className="mockup-log-btn" tabIndex={-1}>Log Activity</button>
          </div>
        </div>

        {/* Category pills */}
        <div className="mockup-category-pills">
          {FLOW_CATEGORIES.map((cat) => (
            <span
              key={cat.key}
              className="mockup-cat-pill"
              style={
                cat.active
                  ? {
                      background: TYPE_ACCENT[cat.key],
                      color: "#fff",
                    }
                  : {
                      background: TYPE_BG[cat.key],
                      color: TYPE_TEXT[cat.key],
                    }
              }
            >
              {cat.icon} {cat.label}
            </span>
          ))}
        </div>

        {/* Activity log */}
        {FLOW_ACTIVITIES.map((act) => (
          <div
            key={act.name}
            className="mockup-activity-item"
            style={{
              background: TYPE_BG[act.category],
              borderLeftColor: TYPE_ACCENT[act.category],
            }}
          >
            <div>
              <div
                className="mockup-activity-name"
                style={{ color: TYPE_TEXT[act.category] }}
              >
                {act.name}
              </div>
              <div className="mockup-activity-meta">{act.timeRange}</div>
            </div>
            <div className="mockup-activity-duration">{act.duration}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─── Sleep feature card ────────────────────────────────────────────────── */
function SleepCard() {
  return (
    <div className="feature-card">
      <div className="feature-card-body">
        <span className="feature-card-icon">😴</span>
        <div className="feature-card-title">Sleep Analytics</div>
        <p className="feature-card-desc">
          Apple Health integration via iPhone Shortcut. A 180-day heatmap visualizes sleep duration over time with week and month views.
        </p>
      </div>

      <div className="feature-mockup">
        <div className="mockup-sleep-header">
          <span className="mockup-sleep-title">Sleep History</span>
          <span className="mockup-sleep-subtitle">via Apple Health · 180d</span>
        </div>

        <div className="mockup-heatmap">
          <div className="mockup-heatmap-grid">
            {SLEEP_CELLS.map((level, i) => (
              <div
                key={i}
                className="mockup-heatmap-cell"
                style={{ background: SLEEP_COLORS[level] }}
              />
            ))}
          </div>
        </div>

        <div className="mockup-sleep-stats">
          <div className="mockup-stat">
            <div className="mockup-stat-value">7.2h</div>
            <div className="mockup-stat-label">Average</div>
          </div>
          <div className="mockup-stat">
            <div className="mockup-stat-value">18d</div>
            <div className="mockup-stat-label">Streak</div>
          </div>
          <div className="mockup-stat">
            <div className="mockup-stat-value">7h 45m</div>
            <div className="mockup-stat-label">Last night</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─── Page ──────────────────────────────────────────────────────────────── */
export default function HomePage() {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="site-wrapper">
      {/* Nav */}
      <nav className="site-nav">
        <div className="site-nav-inner">
          <span className="site-nav-logo">Daily Schedule</span>
          <button
            className="btn-theme"
            onClick={toggleTheme}
            aria-label="Toggle theme"
          >
            {isDark ? "☀️" : "🌙"}
          </button>
        </div>
      </nav>

      <main>
        {/* Hero */}
        <section className="site-content">
          <div className="hero">
            <span className="hero-eyebrow">Personal Project</span>
            <h1>
              Your day,
              <br />
              structured.
            </h1>
            <p className="hero-tagline">
              A personal daily productivity system for tracking routines, timing activities, and monitoring sleep — all in one place.
            </p>
            <p className="hero-meta">
              <a href="https://github.com/MihirSahu/daily-agenda" target="_blank" rel="noopener noreferrer">Source on GitHub</a>
            </p>
          </div>
        </section>

        {/* Features */}
        <section className="site-content">
          <div className="features-section">
            <div className="section-title">Features</div>
            <div className="features-grid">
              <ChecklistCard />
              <FlowCard />
              <SleepCard />
            </div>
          </div>
        </section>

        {/* Tech stack */}
        <section className="site-content">
          <div className="tech-section">
            <div className="section-title">Built With</div>
            <div className="tech-chips">
              {TECH_ITEMS.map((item) => (
                <div key={item.label} className="tech-chip">
                  <span className="tech-chip-icon">{item.icon}</span>
                  {item.label}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="site-content">
        <div className="site-footer">
          <span className="footer-credit">Built by Mihir Sahu</span>
          <a className="footer-private-note" href="https://github.com/MihirSahu/daily-agenda" target="_blank" rel="noopener noreferrer">View source on GitHub</a>
        </div>
      </footer>
    </div>
  );
}

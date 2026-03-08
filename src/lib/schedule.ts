export interface ScheduleItem {
  time: string;
  end: string;
  label: string;
  icon: string;
  type: string;
}

export interface ScheduleConfig {
  data: ScheduleItem[];
  label: string;
  sub: string;
}

export interface TypeColor {
  bg: string;
  text: string;
  accent: string;
}

export const WEEKDAY_GYM: ScheduleItem[] = [
  { time: "7:00 AM", end: "7:10 AM", label: "Wake Up + Hydrate", icon: "☀️", type: "routine" },
  { time: "7:10 AM", end: "8:10 AM", label: "Workout", icon: "💪", type: "fitness" },
  { time: "8:10 AM", end: "8:40 AM", label: "Shower + Get Ready", icon: "🚿", type: "routine" },
  { time: "8:40 AM", end: "9:15 AM", label: "Breakfast + Coffee", icon: "🍳", type: "meals" },
  { time: "9:15 AM", end: "9:30 AM", label: "Buffer / Light Reading", icon: "📖", type: "growth" },
  { time: "9:30 AM", end: "9:45 AM", label: "Commute to Work", icon: "🚗", type: "transit" },
  { time: "10:00 AM", end: "6:00 PM", label: "Work", icon: "💼", type: "work" },
  { time: "6:00 PM", end: "6:15 PM", label: "Commute Home", icon: "🚗", type: "transit" },
  { time: "6:15 PM", end: "6:30 PM", label: "Decompress", icon: "🧘", type: "routine" },
  { time: "6:30 PM", end: "7:00 PM", label: "Reheat + Eat Dinner", icon: "🍽️", type: "meals" },
  { time: "7:00 PM", end: "10:15 PM", label: "Personal Projects", icon: "🛠️", type: "projects" },
  { time: "10:15 PM", end: "10:40 PM", label: "Reading", icon: "📚", type: "growth" },
  { time: "10:40 PM", end: "11:00 PM", label: "Night Routine", icon: "🪥", type: "routine" },
];

export const WEEKDAY_BOULDER: ScheduleItem[] = [
  { time: "7:00 AM", end: "7:20 AM", label: "Wake Up + Get Ready", icon: "☀️", type: "routine" },
  { time: "7:20 AM", end: "8:30 AM", label: "Personal Projects (AM)", icon: "🛠️", type: "projects" },
  { time: "8:30 AM", end: "9:00 AM", label: "Breakfast + Coffee", icon: "🍳", type: "meals" },
  { time: "9:00 AM", end: "9:30 AM", label: "Reading", icon: "📖", type: "growth" },
  { time: "9:30 AM", end: "9:45 AM", label: "Commute to Work", icon: "🚗", type: "transit" },
  { time: "10:00 AM", end: "6:00 PM", label: "Work", icon: "💼", type: "work" },
  { time: "6:00 PM", end: "6:15 PM", label: "Commute Home", icon: "🚗", type: "transit" },
  { time: "6:15 PM", end: "6:30 PM", label: "Change + Light Snack", icon: "🧘", type: "routine" },
  { time: "6:30 PM", end: "7:00 PM", label: "Commute to Gym", icon: "🚗", type: "transit" },
  { time: "7:00 PM", end: "8:00 PM", label: "Bouldering", icon: "🧗", type: "fitness" },
  { time: "8:00 PM", end: "8:30 PM", label: "Commute Home", icon: "🚗", type: "transit" },
  { time: "8:30 PM", end: "9:00 PM", label: "Shower + Reheat + Eat", icon: "🍽️", type: "meals" },
  { time: "9:00 PM", end: "10:15 PM", label: "Personal Projects (PM)", icon: "🛠️", type: "projects" },
  { time: "10:15 PM", end: "10:40 PM", label: "Reading", icon: "📚", type: "growth" },
  { time: "10:40 PM", end: "11:00 PM", label: "Night Routine", icon: "🪥", type: "routine" },
];

export const WEEKEND: ScheduleItem[] = [
  { time: "7:00 AM", end: "7:15 AM", label: "Wake Up + Hydrate", icon: "☀️", type: "routine" },
  { time: "7:15 AM", end: "8:15 AM", label: "Workout", icon: "💪", type: "fitness" },
  { time: "8:15 AM", end: "8:45 AM", label: "Shower + Get Ready", icon: "🚿", type: "routine" },
  { time: "8:45 AM", end: "9:30 AM", label: "Breakfast", icon: "🍳", type: "meals" },
  { time: "9:30 AM", end: "10:00 AM", label: "Reading", icon: "📚", type: "growth" },
  { time: "10:00 AM", end: "1:00 PM", label: "Personal Projects", icon: "🛠️", type: "projects" },
  { time: "1:00 PM", end: "2:00 PM", label: "Meal Prep + Lunch", icon: "🔪", type: "meals" },
  { time: "2:00 PM", end: "6:00 PM", label: "Free Time", icon: "✨", type: "free" },
  { time: "6:00 PM", end: "6:15 PM", label: "Reading", icon: "📖", type: "growth" },
  { time: "6:15 PM", end: "6:45 PM", label: "Eat Dinner", icon: "🍽️", type: "meals" },
  { time: "6:45 PM", end: "10:30 PM", label: "Free Time", icon: "🎮", type: "free" },
  { time: "10:30 PM", end: "10:45 PM", label: "Reading", icon: "📚", type: "growth" },
  { time: "10:45 PM", end: "11:00 PM", label: "Night Routine", icon: "🪥", type: "routine" },
];

export const SCHEDULES: Record<string, ScheduleConfig> = {
  gym: { data: WEEKDAY_GYM, label: "Gym Day", sub: "2–3x/wk" },
  boulder: { data: WEEKDAY_BOULDER, label: "Boulder Day", sub: "2–3x/wk" },
  weekend: { data: WEEKEND, label: "Weekend", sub: "Sat–Sun" },
};

export const TYPE_COLORS: Record<string, TypeColor> = {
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

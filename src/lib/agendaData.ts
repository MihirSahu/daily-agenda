export interface ScheduleItem {
  time: string;
  label: string;
  icon: string;
  type: string;
}

export interface TypeColor {
  bg: string;
  text: string;
  accent: string;
}

export interface ScheduleDefinition {
  data: ScheduleItem[];
  label: string;
  sub: string;
}

export interface ExportChecklistRecord {
  date: string;
  dayType: string;
  checked: Record<string, boolean>;
  updatedAt: string;
}

export interface FlowActivity {
  name: string;
  category: string;
  durationMs: number;
  startedAt: string;
  loggedAt: string;
  compositionMode?: FlowActivityComposition;
  components?: FlowActivityComponent[];
}

export interface ExportFlowRecord {
  date: string;
  activities: FlowActivity[];
  activatedAt: string;
  updatedAt: string;
}

export interface FlowSelectableItem {
  id: string;
  label: string;
  category: string;
  icon: string;
}

export type FlowActivityComposition = "single" | "together" | "sequential";

export interface FlowActivityComponent {
  label: string;
  category: string;
  icon: string;
}

export const DEFAULT_FLOW_CATEGORY_KEY = "work";
export const MULTISELECT_CATEGORY_KEY = "multiselect";
const MULTISELECT_NAME_SEPARATOR = " + ";
const MULTISELECT_SEQUENTIAL_SEPARATOR = " -> ";

export const FLOW_CATEGORIES = [
  { key: "work", label: "Work", icon: "💼" },
  { key: "fitness", label: "Fitness", icon: "💪" },
  { key: "meals", label: "Meals", icon: "🍽️" },
  { key: "projects", label: "Projects", icon: "🛠️" },
  { key: "growth", label: "Growth", icon: "📚" },
  { key: "routine", label: "Routine", icon: "☀️" },
  { key: "transit", label: "Transit", icon: "🚗" },
  { key: "free", label: "Free", icon: "✨" },
  { key: MULTISELECT_CATEGORY_KEY, label: "Multiselect", icon: "➕" },
] as const;

export const FLOW_CATEGORY_BY_KEY = Object.fromEntries(
  FLOW_CATEGORIES.map((category) => [category.key, category])
) as Record<string, (typeof FLOW_CATEGORIES)[number]>;

export const FLOW_QUICK_ADD_ITEMS: ScheduleItem[] = [
  { time: "", label: "Shower", icon: "🚿", type: "routine" },
  { time: "", label: "Errands", icon: "🛍️", type: "routine" },
  { time: "", label: "Podcast", icon: "🎧", type: "growth" },
  { time: "", label: "Life Admin", icon: "🗂️", type: "growth" },
  { time: "", label: "Snack", icon: "🍎", type: "meals" },
];

const WEEKDAY_GYM: ScheduleItem[] = [
  { time: "7:00–7:10 AM", label: "Wake Up", icon: "☀️", type: "routine" },
  { time: "7:10–7:20 AM", label: "Brush", icon: "🪥", type: "routine" },
  { time: "7:20–8:20 AM", label: "Workout", icon: "💪", type: "fitness" },
  { time: "8:20–8:50 AM", label: "Get Ready", icon: "🚿", type: "routine" },
  { time: "8:50–9:15 AM", label: "Breakfast", icon: "🍳", type: "meals" },
  { time: "9:15–9:30 AM", label: "Commute", icon: "🚗", type: "transit" },
  { time: "9:30 AM–5:30 PM", label: "Work", icon: "💼", type: "work" },
  { time: "5:30–5:45 PM", label: "Commute", icon: "🚗", type: "transit" },
  { time: "5:45–6:15 PM", label: "Decompress", icon: "🧘", type: "routine" },
  { time: "6:15–7:00 PM", label: "Dinner", icon: "🍽️", type: "meals" },
  { time: "7:00–10:15 PM", label: "Personal Projects", icon: "🛠️", type: "projects" },
  { time: "10:15–10:40 PM", label: "Reading", icon: "📚", type: "growth" },
  { time: "10:40–11:00 PM", label: "Night Routine", icon: "🪥", type: "routine" },
];

const WEEKDAY_BOULDER: ScheduleItem[] = [
  { time: "7:00–7:10 AM", label: "Wake Up", icon: "☀️", type: "routine" },
  { time: "7:10–7:20 AM", label: "Brush", icon: "🪥", type: "routine" },
  { time: "7:20–8:20 AM", label: "Bouldering", icon: "🧗", type: "fitness" },
  { time: "8:20–8:50 AM", label: "Get Ready", icon: "🚿", type: "routine" },
  { time: "8:50–9:15 AM", label: "Breakfast", icon: "🍳", type: "meals" },
  { time: "9:15–9:30 AM", label: "Commute", icon: "🚗", type: "transit" },
  { time: "9:30 AM–5:30 PM", label: "Work", icon: "💼", type: "work" },
  { time: "5:30–5:45 PM", label: "Commute", icon: "🚗", type: "transit" },
  { time: "5:45–6:15 PM", label: "Decompress", icon: "🧘", type: "routine" },
  { time: "6:15–7:00 PM", label: "Dinner", icon: "🍽️", type: "meals" },
  { time: "7:00–10:15 PM", label: "Personal Projects", icon: "🛠️", type: "projects" },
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
  { time: "1:00–1:30 PM", label: "Meal Prep", icon: "🔪", type: "meals" },
  { time: "1:30–2:00 PM", label: "Lunch", icon: "🍽️", type: "meals" },
  { time: "2:00–6:00 PM", label: "Free Time", icon: "✨", type: "free" },
  { time: "6:00–6:15 PM", label: "Reading", icon: "📖", type: "growth" },
  { time: "6:15–6:45 PM", label: "Dinner", icon: "🍽️", type: "meals" },
  { time: "6:45–10:30 PM", label: "Free Time", icon: "✨", type: "free" },
  { time: "10:30–10:45 PM", label: "Reading", icon: "📚", type: "growth" },
  { time: "10:45–11:00 PM", label: "Night Routine", icon: "🪥", type: "routine" },
];

export const SCHEDULES: Record<string, ScheduleDefinition> = {
  gym: { data: WEEKDAY_GYM, label: "Gym Day", sub: "2–3x/wk" },
  boulder: { data: WEEKDAY_BOULDER, label: "Boulder Day", sub: "2–3x/wk" },
  weekend: { data: WEEKEND, label: "Weekend", sub: "Sat–Sun" },
};

export const ALL_SCHEDULE_ITEMS = Object.values(SCHEDULES).flatMap(
  (schedule) => schedule.data
);

export const BUILTIN_FLOW_SELECT_ITEMS: FlowSelectableItem[] = Array.from(
  new Map(
    [...ALL_SCHEDULE_ITEMS, ...FLOW_QUICK_ADD_ITEMS].map((item) => [
      item.label,
      {
        id: `builtin:${item.label}`,
        label: item.label,
        category: item.type,
        icon: item.icon,
      },
    ])
  ).values()
);

export const CHECKLIST_ACTIVITY_ITEMS = Array.from(
  new Map(
    ALL_SCHEDULE_ITEMS.map((item) => [
      item.label,
      {
        label: item.label,
        icon: item.icon,
        type: item.type,
      },
    ])
  ).values()
);

export const FLOW_ACTIVITY_ITEMS = BUILTIN_FLOW_SELECT_ITEMS.map((item) => ({
  label: item.label,
  icon: item.icon,
  category: item.category,
}));

export const LIGHT_TYPE_COLORS: Record<string, TypeColor> = {
  routine: { bg: "#f0f0ef", text: "#6b6b6b", accent: "#a0a0a0" },
  fitness: { bg: "#fef3e2", text: "#b5651d", accent: "#e8943a" },
  meals: { bg: "#f0f7ee", text: "#4a7c3f", accent: "#6aad5a" },
  work: { bg: "#eef2f9", text: "#3d5a99", accent: "#5b7ec2" },
  transit: { bg: "#f5f0f8", text: "#7b6b8a", accent: "#9d8aaf" },
  projects: { bg: "#fff8e6", text: "#9a7b2d", accent: "#c9a83e" },
  growth: { bg: "#eef8f8", text: "#3a7d7d", accent: "#5aadad" },
  sleep: { bg: "#eeeef5", text: "#5555a0", accent: "#7777c2" },
  free: { bg: "#fdf0f4", text: "#a05070", accent: "#d06a90" },
  multiselect: { bg: "#f3effb", text: "#6c53a5", accent: "#8e71cc" },
};

export const DARK_TYPE_COLORS: Record<string, TypeColor> = {
  routine: { bg: "#2a2a28", text: "#b0b0b0", accent: "#777" },
  fitness: { bg: "#2e2418", text: "#e8a85a", accent: "#c97a2a" },
  meals: { bg: "#1c2e1a", text: "#7cc06f", accent: "#5a9a4f" },
  work: { bg: "#1a2240", text: "#8eaadd", accent: "#5b7ec2" },
  transit: { bg: "#261e30", text: "#b8a0cc", accent: "#8e75a8" },
  projects: { bg: "#2e2a15", text: "#ddbf55", accent: "#b89830" },
  growth: { bg: "#1a2e2e", text: "#6fc0c0", accent: "#4a9999" },
  sleep: { bg: "#1e1e30", text: "#9999d0", accent: "#6666aa" },
  free: { bg: "#301a22", text: "#d88aa5", accent: "#b85a78" },
  multiselect: { bg: "#241d34", text: "#c3afea", accent: "#9c7be0" },
};

export function getScheduleMeta(dayType: string): ScheduleDefinition {
  return SCHEDULES[dayType] || SCHEDULES.gym;
}

export function displayDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

export function displayLongDate(date: Date): string {
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getLocalDayEndIso(date: Date): string {
  const dayEnd = new Date(date);
  dayEnd.setDate(dayEnd.getDate() + 1);
  dayEnd.setHours(0, 0, 0, 0);
  return dayEnd.toISOString();
}

export function parseDateKey(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function isToday(date: Date): boolean {
  const today = new Date();
  return formatLocalDate(date) === formatLocalDate(today);
}

export function getDefaultDayType(date: Date): string {
  const day = date.getDay();
  if (day === 0 || day === 6) return "weekend";
  if (day === 2 || day === 4) return "boulder";
  return "gym";
}

export function formatElapsed(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (hrs > 0) return `${hrs}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

export function formatDuration(ms: number): string {
  const totalMin = Math.round(ms / 60000);
  if (totalMin < 60) return `${totalMin}m`;
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

export function formatTime(isoStr: string): string {
  const d = new Date(isoStr);
  return d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatFlowCategoryLabel(category: string): string {
  return (
    FLOW_CATEGORY_BY_KEY[category]?.label ||
    category.charAt(0).toUpperCase() + category.slice(1)
  );
}

export function formatFlowSelectionName(
  items: Array<Pick<FlowSelectableItem, "label">>,
  compositionMode: FlowActivityComposition = "single"
): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0].label;

  const separator =
    compositionMode === "sequential"
      ? MULTISELECT_SEQUENTIAL_SEPARATOR
      : MULTISELECT_NAME_SEPARATOR;

  return items.map((item) => item.label).join(separator);
}

export function formatFlowCompositionLabel(
  compositionMode: Exclude<FlowActivityComposition, "single">
): string {
  return compositionMode === "together" ? "Together" : "Sequential";
}

export function getFlowActivityRelationLabel(
  activity: Pick<FlowActivity, "compositionMode" | "components">
): string | null {
  if (!activity.components || activity.components.length <= 1) {
    return null;
  }

  if (
    activity.compositionMode !== "together" &&
    activity.compositionMode !== "sequential"
  ) {
    return null;
  }

  return formatFlowCompositionLabel(activity.compositionMode);
}

export function parseScheduleStartMinutes(timeStr: string): number {
  const startPart = timeStr.split("–")[0].trim();
  const isPM =
    /PM/i.test(timeStr.split("–")[0]) ||
    (/PM/i.test(timeStr) && !/AM/i.test(timeStr.split("–")[0]));
  const isAM =
    /AM/i.test(timeStr.split("–")[0]) ||
    (/AM/i.test(timeStr) && !/PM/i.test(timeStr.split("–")[0]));
  const cleaned = startPart.replace(/\s*(AM|PM)/i, "");
  const [h, m] = cleaned.split(":").map(Number);
  let hours = h;
  if (isPM && h !== 12) hours += 12;
  if (isAM && h === 12) hours = 0;
  return hours * 60 + (m || 0);
}

export function isoToMinutesSinceMidnight(isoStr: string): number {
  const d = new Date(isoStr);
  return d.getHours() * 60 + d.getMinutes();
}

export function getMonthFolder(date: Date): string {
  return String(date.getMonth() + 1).padStart(2, "0");
}

export function getWeekFolder(date: Date): string {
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

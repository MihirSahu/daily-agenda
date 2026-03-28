export const SLEEP_HEATMAP_DAYS = 180;
export const SLEEP_WEEKDAY_LABELS = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
] as const;

export type SleepDurationBucket =
  | "none"
  | "under4h"
  | "under6h"
  | "under7_5h"
  | "under9h"
  | "over9h";

export type SleepViewMode = "180d" | "week" | "month";

export interface SleepSampleInput {
  wakeDate: string;
  startAt: string;
  endAt: string;
  category: string;
}

export interface SleepNightRecord {
  date: string;
  totalSleepMinutes: number;
  sleepStartAt: string;
  sleepEndAt: string;
  sampleCount: number;
  source: "apple_health_shortcut";
  lastIngestedAt: string;
  updatedAt: string;
}

export interface SleepCalendarCell {
  date: string;
  totalSleepMinutes: number | null;
  bucket: SleepDurationBucket;
  isFuture: boolean;
  isPlaceholder: boolean;
}

export interface SleepSyncStatus {
  tokenPreview: string;
  lastAttemptAt: string | null;
  lastSuccessAt: string | null;
  lastError: string | null;
  lastWindowDays: number | null;
  latestNightDate: string | null;
  isStale: boolean;
}

export interface SleepPageData {
  hasActiveSource: boolean;
  syncStatus: SleepSyncStatus | null;
  nights: SleepNightRecord[];
  earliestNightDate: string | null;
  latestNightDate: string | null;
}

export interface SleepViewPage {
  mode: SleepViewMode;
  pageOffset: number;
  title: string;
  pageStartDate: string;
  pageEndDate: string;
  cells: SleepCalendarCell[];
  canPageOlder: boolean;
  canPageNewer: boolean;
}

export interface SleepGridCell extends SleepCalendarCell {
  key: string;
}

export interface SleepMonthLabel {
  column: number;
  label: string;
}

export interface SleepMonthGrid {
  cells: SleepGridCell[];
  weekdayLabels: readonly string[];
}

export interface SleepMonthSection {
  key: string;
  title: string;
  grid: SleepMonthGrid;
}

export interface SleepLongRangeGrid {
  cells: SleepGridCell[];
  monthLabels: SleepMonthLabel[];
  columnCount: number;
}

const SLEEP_BUCKET_COLORS: Record<SleepDurationBucket, string> = {
  none: "#ecebe6",
  under4h: "#f6d6c5",
  under6h: "#efb28e",
  under7_5h: "#b8d1a0",
  under9h: "#7caf67",
  over9h: "#3f6f34",
};

const DARK_SLEEP_BUCKET_COLORS: Record<SleepDurationBucket, string> = {
  none: "#2a2a2a",
  under4h: "#5a3426",
  under6h: "#8a5438",
  under7_5h: "#4f6941",
  under9h: "#6aa45a",
  over9h: "#96d07e",
};

function padDatePart(value: number): string {
  return value.toString().padStart(2, "0");
}

function formatMonthDay(dateKey: string): string {
  return parseLocalDateKey(dateKey).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function formatMonthDayYear(dateKey: string): string {
  return parseLocalDateKey(dateKey).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatPageRangeTitle(
  startDateKey: string,
  endDateKey: string,
): string {
  const startDate = parseLocalDateKey(startDateKey);
  const endDate = parseLocalDateKey(endDateKey);

  if (startDate.getFullYear() !== endDate.getFullYear()) {
    return `${formatMonthDayYear(startDateKey)} - ${formatMonthDayYear(endDateKey)}`;
  }

  return `${formatMonthDay(startDateKey)} - ${formatMonthDayYear(endDateKey)}`;
}

function createPlaceholderCell(key: string): SleepGridCell {
  return {
    key,
    date: "",
    totalSleepMinutes: null,
    bucket: "none",
    isFuture: false,
    isPlaceholder: true,
  };
}

function buildNightMap(
  nights: SleepNightRecord[],
): Map<string, SleepNightRecord> {
  return new Map(nights.map((night) => [night.date, night]));
}

function buildRangeCells(
  nights: SleepNightRecord[],
  startDateKey: string,
  endDateKey: string,
  todayDateKey: string,
): SleepCalendarCell[] {
  const nightMap = buildNightMap(nights);
  const cells: SleepCalendarCell[] = [];

  for (
    let dateKey = startDateKey;
    dateKey <= endDateKey;
    dateKey = addLocalDays(dateKey, 1)
  ) {
    const isFuture = dateKey > todayDateKey;
    const totalSleepMinutes = isFuture
      ? null
      : (nightMap.get(dateKey)?.totalSleepMinutes ?? null);

    cells.push({
      date: dateKey,
      totalSleepMinutes,
      bucket: getSleepBucket(totalSleepMinutes),
      isFuture,
      isPlaceholder: false,
    });
  }

  return cells;
}

function buildViewPage(
  mode: SleepViewMode,
  nights: SleepNightRecord[],
  pageOffset: number,
  todayDateKey: string,
  earliestNightDate: string | null,
  pageStartDate: string,
  pageEndDate: string,
  title: string,
): SleepViewPage {
  return {
    mode,
    pageOffset,
    title,
    pageStartDate,
    pageEndDate,
    cells: buildRangeCells(nights, pageStartDate, pageEndDate, todayDateKey),
    canPageOlder:
      earliestNightDate !== null && earliestNightDate < pageStartDate,
    canPageNewer: pageOffset > 0,
  };
}

export function formatLocalDateKey(date: Date): string {
  return `${date.getFullYear()}-${padDatePart(date.getMonth() + 1)}-${padDatePart(
    date.getDate(),
  )}`;
}

export function parseLocalDateKey(dateKey: string): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function addLocalDays(dateKey: string, days: number): string {
  const date = parseLocalDateKey(dateKey);
  date.setDate(date.getDate() + days);
  return formatLocalDateKey(date);
}

export function startOfWeek(dateKey: string): string {
  const date = parseLocalDateKey(dateKey);
  date.setDate(date.getDate() - date.getDay());
  return formatLocalDateKey(date);
}

export function endOfWeek(dateKey: string): string {
  return addLocalDays(startOfWeek(dateKey), 6);
}

export function startOfMonth(dateKey: string): string {
  const date = parseLocalDateKey(dateKey);
  return formatLocalDateKey(new Date(date.getFullYear(), date.getMonth(), 1));
}

export function endOfMonth(dateKey: string): string {
  const date = parseLocalDateKey(dateKey);
  return formatLocalDateKey(
    new Date(date.getFullYear(), date.getMonth() + 1, 0),
  );
}

export function addLocalMonths(dateKey: string, months: number): string {
  const date = parseLocalDateKey(dateKey);
  return formatLocalDateKey(
    new Date(date.getFullYear(), date.getMonth() + months, 1),
  );
}

export function getSleepBucket(
  totalSleepMinutes: number | null | undefined,
): SleepDurationBucket {
  if (totalSleepMinutes === null || totalSleepMinutes === undefined) {
    return "none";
  }
  if (totalSleepMinutes < 240) return "under4h";
  if (totalSleepMinutes < 360) return "under6h";
  if (totalSleepMinutes < 450) return "under7_5h";
  if (totalSleepMinutes < 540) return "under9h";
  return "over9h";
}

export function getSleepBucketColor(
  bucket: SleepDurationBucket,
  isDark: boolean,
): string {
  return isDark
    ? DARK_SLEEP_BUCKET_COLORS[bucket]
    : SLEEP_BUCKET_COLORS[bucket];
}

export function getSleepBucketLabel(bucket: SleepDurationBucket): string {
  switch (bucket) {
    case "none":
      return "No data";
    case "under4h":
      return "<4h";
    case "under6h":
      return "4h-6h";
    case "under7_5h":
      return "6h-7.5h";
    case "under9h":
      return "7.5h-9h";
    case "over9h":
      return ">9h";
  }
}

export function formatSleepDurationMinutes(
  totalSleepMinutes: number | null | undefined,
): string {
  if (totalSleepMinutes === null || totalSleepMinutes === undefined) {
    return "No data";
  }

  const hours = Math.floor(totalSleepMinutes / 60);
  const minutes = totalSleepMinutes % 60;

  if (hours === 0) {
    return `${minutes}m`;
  }

  if (minutes === 0) {
    return `${hours}h`;
  }

  return `${hours}h ${minutes}m`;
}

export function formatSleepDate(dateKey: string): string {
  return parseLocalDateKey(dateKey).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function getDefaultSelectedSleepDate(
  cells: SleepCalendarCell[],
): string | null {
  const selectableCells = cells.filter(
    (cell) => !cell.isPlaceholder && !cell.isFuture,
  );

  if (selectableCells.length === 0) {
    return null;
  }

  const latestWithData = [...selectableCells]
    .reverse()
    .find((cell) => cell.totalSleepMinutes !== null);

  return (
    latestWithData?.date ?? selectableCells[selectableCells.length - 1].date
  );
}

export function build180DayPage(
  nights: SleepNightRecord[],
  pageOffset: number,
  todayDateKey: string,
  earliestNightDate: string | null,
): SleepViewPage {
  const pageEndDate = addLocalDays(
    todayDateKey,
    -(pageOffset * SLEEP_HEATMAP_DAYS),
  );
  const pageStartDate = addLocalDays(pageEndDate, -(SLEEP_HEATMAP_DAYS - 1));

  return buildViewPage(
    "180d",
    nights,
    pageOffset,
    todayDateKey,
    earliestNightDate,
    pageStartDate,
    pageEndDate,
    formatPageRangeTitle(pageStartDate, pageEndDate),
  );
}

export function buildWeekPage(
  nights: SleepNightRecord[],
  pageOffset: number,
  todayDateKey: string,
  earliestNightDate: string | null,
): SleepViewPage {
  const currentWeekStart = startOfWeek(todayDateKey);
  const pageStartDate = addLocalDays(currentWeekStart, -(pageOffset * 7));
  const pageEndDate = endOfWeek(pageStartDate);

  return buildViewPage(
    "week",
    nights,
    pageOffset,
    todayDateKey,
    earliestNightDate,
    pageStartDate,
    pageEndDate,
    formatPageRangeTitle(pageStartDate, pageEndDate),
  );
}

export function buildMonthPage(
  nights: SleepNightRecord[],
  pageOffset: number,
  todayDateKey: string,
  earliestNightDate: string | null,
): SleepViewPage {
  const currentMonthStart = startOfMonth(todayDateKey);
  const pageStartDate = addLocalMonths(currentMonthStart, -pageOffset);
  const pageEndDate = endOfMonth(pageStartDate);

  return buildViewPage(
    "month",
    nights,
    pageOffset,
    todayDateKey,
    earliestNightDate,
    pageStartDate,
    pageEndDate,
    parseLocalDateKey(pageStartDate).toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    }),
  );
}

export function buildSleepViewPage(
  mode: SleepViewMode,
  nights: SleepNightRecord[],
  pageOffset: number,
  todayDateKey: string,
  earliestNightDate: string | null,
): SleepViewPage {
  switch (mode) {
    case "week":
      return buildWeekPage(nights, pageOffset, todayDateKey, earliestNightDate);
    case "month":
      return buildMonthPage(
        nights,
        pageOffset,
        todayDateKey,
        earliestNightDate,
      );
    case "180d":
    default:
      return build180DayPage(
        nights,
        pageOffset,
        todayDateKey,
        earliestNightDate,
      );
  }
}

export function buildSleepHeatmapGrid(
  cells: SleepCalendarCell[],
): SleepLongRangeGrid {
  if (cells.length === 0) {
    return { cells: [], monthLabels: [], columnCount: 1 };
  }

  const offset = parseLocalDateKey(cells[0].date).getDay();
  const paddedCells: SleepGridCell[] = Array.from(
    { length: offset },
    (_, index) => createPlaceholderCell(`placeholder-${index}`),
  );
  const monthLabels: SleepMonthLabel[] = [];
  let lastMonthKey = "";

  for (const [index, cell] of cells.entries()) {
    const date = parseLocalDateKey(cell.date);
    const monthKey = `${date.getFullYear()}-${date.getMonth()}`;
    const column = Math.floor((offset + index) / 7) + 1;

    if (monthKey !== lastMonthKey) {
      monthLabels.push({
        column,
        label: date.toLocaleDateString("en-US", { month: "short" }),
      });
      lastMonthKey = monthKey;
    }

    paddedCells.push({
      ...cell,
      key: cell.date,
    });
  }

  const remainder = paddedCells.length % 7;
  if (remainder !== 0) {
    for (let index = 0; index < 7 - remainder; index += 1) {
      paddedCells.push(createPlaceholderCell(`tail-placeholder-${index}`));
    }
  }

  return {
    cells: paddedCells,
    monthLabels,
    columnCount: Math.max(1, Math.ceil(paddedCells.length / 7)),
  };
}

export function buildWeekGrid(cells: SleepCalendarCell[]): SleepMonthGrid {
  return {
    cells: cells.map((cell) => ({
      ...cell,
      key: cell.date,
    })),
    weekdayLabels: SLEEP_WEEKDAY_LABELS,
  };
}

export function buildMonthGrid(cells: SleepCalendarCell[]): SleepMonthGrid {
  if (cells.length === 0) {
    return { cells: [], weekdayLabels: SLEEP_WEEKDAY_LABELS };
  }

  const monthStartDate = startOfMonth(cells[0].date);
  const monthEndDate = endOfMonth(cells[0].date);
  const visibleCells = new Map(cells.map((cell) => [cell.date, cell]));
  const leadingPlaceholders = parseLocalDateKey(monthStartDate).getDay();
  const paddedCells: SleepGridCell[] = Array.from(
    { length: leadingPlaceholders },
    (_, index) =>
      createPlaceholderCell(`month-leading-${monthStartDate}-${index}`),
  );

  for (
    let dateKey = monthStartDate;
    dateKey <= monthEndDate;
    dateKey = addLocalDays(dateKey, 1)
  ) {
    const visibleCell = visibleCells.get(dateKey);
    if (visibleCell) {
      paddedCells.push({
        ...visibleCell,
        key: visibleCell.date,
      });
      continue;
    }

    paddedCells.push(createPlaceholderCell(`month-hidden-${dateKey}`));
  }

  const remainder = paddedCells.length % 7;
  if (remainder !== 0) {
    for (let index = 0; index < 7 - remainder; index += 1) {
      paddedCells.push(
        createPlaceholderCell(`month-trailing-${monthEndDate}-${index}`),
      );
    }
  }

  return {
    cells: paddedCells,
    weekdayLabels: SLEEP_WEEKDAY_LABELS,
  };
}

export function build180DayMonthSections(
  cells: SleepCalendarCell[],
): SleepMonthSection[] {
  if (cells.length === 0) {
    return [];
  }

  const sections = new Map<string, SleepCalendarCell[]>();

  for (const cell of cells) {
    const date = parseLocalDateKey(cell.date);
    const sectionKey = `${date.getFullYear()}-${padDatePart(date.getMonth() + 1)}`;
    const sectionCells = sections.get(sectionKey);

    if (sectionCells) {
      sectionCells.push(cell);
      continue;
    }

    sections.set(sectionKey, [cell]);
  }

  return Array.from(sections.entries())
    .map(([key, sectionCells]) => ({
      key,
      title: parseLocalDateKey(sectionCells[0].date).toLocaleDateString(
        "en-US",
        {
          month: "long",
          year: "numeric",
        },
      ),
      grid: buildMonthGrid(sectionCells),
    }))
    .reverse();
}

export function getSleepWebhookUrl(): string {
  const isProd = process.env.NEXT_PUBLIC_APP_ENV === "prod";
  const convexUrl = isProd
    ? process.env.NEXT_PUBLIC_CONVEX_URL_PROD
    : process.env.NEXT_PUBLIC_CONVEX_URL;

  if (!convexUrl) {
    return "";
  }

  try {
    const parsed = new URL(convexUrl);
    parsed.hostname = parsed.hostname.replace(
      /\.convex\.cloud$/,
      ".convex.site",
    );
    parsed.pathname = "/sleep/apple-health";
    parsed.search = "";
    parsed.hash = "";
    return parsed.toString();
  } catch {
    return "";
  }
}

import {
  CHECKLIST_ACTIVITY_ITEMS,
  FLOW_ACTIVITY_ITEMS,
  type ExportChecklistRecord,
  type ExportFlowRecord,
  formatLocalDate,
  getDefaultDayType,
  getScheduleMeta,
  parseDateKey,
} from "./agendaData";

export type AveragesRange = "30d" | "90d" | "all";

export interface ChecklistAverageRow {
  label: string;
  icon: string;
  type: string;
  eligibleSlots: number;
  completedSlots: number;
  completionRate: number;
}

export interface FlowAverageRow {
  label: string;
  icon: string;
  category: string;
  daysUsed: number;
  totalMinutes: number;
  averageMinutesPerDay: number;
}

export interface ChecklistAveragesResult {
  rows: ChecklistAverageRow[];
  daysInWindow: number;
  hasHistory: boolean;
}

export interface FlowAveragesResult {
  rows: FlowAverageRow[];
  daysInWindow: number;
  hasHistory: boolean;
  hasWindowData: boolean;
}

const RANGE_DAY_COUNTS: Record<Exclude<AveragesRange, "all">, number> = {
  "30d": 30,
  "90d": 90,
};

const FLOW_ACTIVITY_LABELS = new Set(
  FLOW_ACTIVITY_ITEMS.map((item) => item.label)
);

function getYesterday(today: Date): Date {
  const yesterday = new Date(today);
  yesterday.setHours(0, 0, 0, 0);
  yesterday.setDate(yesterday.getDate() - 1);
  return yesterday;
}

function getFixedDateWindow(range: Exclude<AveragesRange, "all">, today: Date): string[] {
  const endDate = getYesterday(today);
  const days = RANGE_DAY_COUNTS[range];
  const keys: string[] = [];

  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = new Date(endDate);
    date.setDate(endDate.getDate() - offset);
    keys.push(formatLocalDate(date));
  }

  return keys;
}

function buildDateWindowFromStart(startDateKey: string, today: Date): string[] {
  const startDate = parseDateKey(startDateKey);
  const endDate = getYesterday(today);

  if (startDate.getTime() > endDate.getTime()) {
    return [];
  }

  const keys: string[] = [];
  const cursor = new Date(startDate);
  cursor.setHours(0, 0, 0, 0);

  while (cursor.getTime() <= endDate.getTime()) {
    keys.push(formatLocalDate(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }

  return keys;
}

function getChecklistWindow(
  records: ExportChecklistRecord[],
  range: AveragesRange,
  today: Date
): string[] {
  if (range !== "all") {
    return getFixedDateWindow(range, today);
  }

  if (records.length === 0) {
    return [];
  }

  return buildDateWindowFromStart(records[0].date, today);
}

function getIncludedFlowActivityName(name: string): string | null {
  const trimmedName = name.trim();
  return FLOW_ACTIVITY_LABELS.has(trimmedName) ? trimmedName : null;
}

function getFlowWindow(
  records: ExportFlowRecord[],
  range: AveragesRange,
  today: Date
): { dateKeys: string[]; hasHistory: boolean } {
  const hasHistory = records.some((record) =>
    record.activities.some((activity) => getIncludedFlowActivityName(activity.name))
  );

  if (range !== "all") {
    return {
      dateKeys: getFixedDateWindow(range, today),
      hasHistory,
    };
  }

  const earliestIncludedRecord = records.find((record) =>
    record.activities.some((activity) => getIncludedFlowActivityName(activity.name))
  );

  if (!earliestIncludedRecord) {
    return { dateKeys: [], hasHistory: false };
  }

  return {
    dateKeys: buildDateWindowFromStart(earliestIncludedRecord.date, today),
    hasHistory: true,
  };
}

export function getRangeLabel(range: AveragesRange): string {
  if (range === "30d") return "30D";
  if (range === "90d") return "90D";
  return "All Time";
}

export function buildChecklistAverages(
  records: ExportChecklistRecord[],
  range: AveragesRange,
  today = new Date()
): ChecklistAveragesResult {
  const dateKeys = getChecklistWindow(records, range, today);
  const recordByDate = new Map(records.map((record) => [record.date, record]));

  const rows = CHECKLIST_ACTIVITY_ITEMS.map((activity) => {
    let eligibleSlots = 0;
    let completedSlots = 0;

    for (const dateKey of dateKeys) {
      const record = recordByDate.get(dateKey);
      const effectiveDayType =
        record?.dayType || getDefaultDayType(parseDateKey(dateKey));
      const schedule = getScheduleMeta(effectiveDayType).data;

      schedule.forEach((item, index) => {
        if (item.label !== activity.label) {
          return;
        }

        eligibleSlots += 1;
        if (record?.checked?.[index]) {
          completedSlots += 1;
        }
      });
    }

    const completionRate =
      eligibleSlots > 0 ? completedSlots / eligibleSlots : 0;

    return {
      label: activity.label,
      icon: activity.icon,
      type: activity.type,
      eligibleSlots,
      completedSlots,
      completionRate,
    };
  })
    .filter((row) => row.eligibleSlots > 0)
    .sort(
      (a, b) =>
        b.completionRate - a.completionRate ||
        a.label.localeCompare(b.label)
    );

  return {
    rows,
    daysInWindow: dateKeys.length,
    hasHistory: records.length > 0,
  };
}

export function buildFlowAverages(
  records: ExportFlowRecord[],
  range: AveragesRange,
  today = new Date()
): FlowAveragesResult {
  const { dateKeys, hasHistory } = getFlowWindow(records, range, today);
  const windowDateSet = new Set(dateKeys);
  const totalsByLabel = new Map<string, number>();
  const daysUsedByLabel = new Map<string, Set<string>>();

  for (const record of records) {
    if (!windowDateSet.has(record.date)) {
      continue;
    }

    for (const activity of record.activities) {
      const includedName = getIncludedFlowActivityName(activity.name);
      if (!includedName) {
        continue;
      }

      totalsByLabel.set(
        includedName,
        (totalsByLabel.get(includedName) || 0) + activity.durationMs / 60000
      );

      if (!daysUsedByLabel.has(includedName)) {
        daysUsedByLabel.set(includedName, new Set<string>());
      }
      daysUsedByLabel.get(includedName)?.add(record.date);
    }
  }

  const rows = FLOW_ACTIVITY_ITEMS.map((activity) => {
    const totalMinutes = totalsByLabel.get(activity.label) || 0;
    const daysUsed = daysUsedByLabel.get(activity.label)?.size || 0;

    return {
      label: activity.label,
      icon: activity.icon,
      category: activity.category,
      daysUsed,
      totalMinutes,
      averageMinutesPerDay:
        dateKeys.length > 0 ? totalMinutes / dateKeys.length : 0,
    };
  })
    .filter((row) => row.totalMinutes > 0)
    .sort(
      (a, b) =>
        b.averageMinutesPerDay - a.averageMinutesPerDay ||
        a.label.localeCompare(b.label)
    );

  return {
    rows,
    daysInWindow: dateKeys.length,
    hasHistory,
    hasWindowData: rows.length > 0,
  };
}

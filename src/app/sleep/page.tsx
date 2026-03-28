"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useTheme } from "@/hooks/useTheme";
import {
  SLEEP_WEEKDAY_LABELS,
  build180DayMonthSections,
  buildMonthGrid,
  buildSleepHeatmapGrid,
  buildSleepViewPage,
  buildWeekGrid,
  formatLocalDateKey,
  formatSleepDate,
  formatSleepDurationMinutes,
  getDefaultSelectedSleepDate,
  getSleepBucketColor,
  getSleepBucketLabel,
  getSleepWebhookUrl,
  parseLocalDateKey,
  type SleepCalendarCell,
  type SleepNightRecord,
  type SleepViewMode,
} from "@/lib/sleep";

const LEGEND_BUCKETS = [
  "none",
  "under4h",
  "under6h",
  "under7_5h",
  "under9h",
  "over9h",
] as const;

const SHORTCUT_STEPS = [
  "Create an iPhone personal automation that runs daily at 9:00 AM.",
  "Use Health Samples to fetch sleep records for the last 2 days, or increase that window for a one-time backfill.",
  "Build a JSON dictionary with source, sentAt, windowDays, and a samples array containing wakeDate, startAt, endAt, and category. wakeDate can be YYYY-MM-DD, ISO 8601, or Shortcut date text like Jan 5, 2026 at 7:42 AM, and it owns the night before any fallback.",
  "Send the JSON to the webhook URL with Get Contents of URL and an Authorization header set to Bearer <token>.",
  "If wakeDate is omitted or invalid, the backend derives the wake-up day from endAt and then startAt.",
];

const VIEW_OPTIONS: Array<{ id: SleepViewMode; label: string; copy: string }> =
  [
    {
      id: "180d",
      label: "180D",
      copy: "Scan 180-day chunks of nightly sleep totals and tap any day to inspect the exact wake-up date duration.",
    },
    {
      id: "week",
      label: "Week",
      copy: "Review one Sunday-through-Saturday week at a time, including recent future days as disabled calendar blanks.",
    },
    {
      id: "month",
      label: "Month",
      copy: "Browse full calendar months and page backward until you reach the earliest synced Apple Health night.",
    },
  ];

function formatSyncTimestamp(timestamp: string | null): string {
  if (!timestamp) {
    return "Never";
  }

  return new Date(timestamp).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function isSelectableSleepCell(cell: SleepCalendarCell): boolean {
  return !cell.isPlaceholder && !cell.isFuture;
}

function getCalendarCellTitle(cell: SleepCalendarCell): string {
  return `${formatSleepDate(cell.date)} - ${formatSleepDurationMinutes(
    cell.totalSleepMinutes,
  )}`;
}

function SleepCalendarButton({
  cell,
  isDark,
  isSelected,
  onSelect,
  showDuration,
}: {
  cell: SleepCalendarCell;
  isDark: boolean;
  isSelected: boolean;
  onSelect: (date: string) => void;
  showDuration: boolean;
}) {
  if (cell.isPlaceholder) {
    return <div className="sleep-calendar-cell sleep-calendar-placeholder" />;
  }

  const dayNumber = parseLocalDateKey(cell.date).getDate();

  if (cell.isFuture) {
    return (
      <div className="sleep-calendar-cell sleep-calendar-future">
        <span className="sleep-calendar-day">{dayNumber}</span>
      </div>
    );
  }

  return (
    <button
      type="button"
      className={`sleep-calendar-cell ${isSelected ? "selected" : ""}`}
      style={{ background: getSleepBucketColor(cell.bucket, isDark) }}
      onClick={() => onSelect(cell.date)}
      title={getCalendarCellTitle(cell)}
    >
      <span className="sleep-calendar-day">{dayNumber}</span>
      {showDuration ? (
        <span className="sleep-calendar-meta">
          {formatSleepDurationMinutes(cell.totalSleepMinutes)}
        </span>
      ) : null}
    </button>
  );
}

export default function SleepPage() {
  const { isAuthenticated, isLoading: isConvexLoading } = useConvexAuth();
  const { isDark, toggleTheme } = useTheme();
  const pageData = useQuery(
    api.sleep.getPageData,
    isAuthenticated ? {} : "skip",
  );
  const generateSyncToken = useMutation(api.sleep.generateSyncToken);
  const rotateSyncToken = useMutation(api.sleep.rotateSyncToken);
  const [revealedToken, setRevealedToken] = useState<string | null>(null);
  const [selectedView, setSelectedView] = useState<SleepViewMode>("month");
  const [pageOffset, setPageOffset] = useState(0);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isGeneratingToken, setIsGeneratingToken] = useState(false);
  const [isRotatingToken, setIsRotatingToken] = useState(false);

  const isLoading =
    isConvexLoading || (isAuthenticated && pageData === undefined);
  const webhookUrl = getSleepWebhookUrl();
  const todayDateKey = useMemo(() => formatLocalDateKey(new Date()), []);
  const sleepNights = (pageData?.nights ?? []) as SleepNightRecord[];
  const activeViewConfig =
    VIEW_OPTIONS.find((option) => option.id === selectedView) ??
    VIEW_OPTIONS[0];
  const activePage = useMemo(
    () =>
      buildSleepViewPage(
        selectedView,
        sleepNights,
        pageOffset,
        todayDateKey,
        pageData?.earliestNightDate ?? null,
      ),
    [
      pageData?.earliestNightDate,
      pageOffset,
      selectedView,
      sleepNights,
      todayDateKey,
    ],
  );
  const hasSleepHistory = sleepNights.length > 0;
  const heatmapGrid = useMemo(
    () => buildSleepHeatmapGrid(activePage.cells),
    [activePage.cells],
  );
  const heatmapMonthSections = useMemo(
    () => build180DayMonthSections(activePage.cells),
    [activePage.cells],
  );
  const weekGrid = useMemo(
    () => buildWeekGrid(activePage.cells),
    [activePage.cells],
  );
  const monthGrid = useMemo(
    () => buildMonthGrid(activePage.cells),
    [activePage.cells],
  );
  const selectedCell = useMemo(() => {
    if (!selectedDate) {
      return null;
    }

    const match =
      activePage.cells.find((cell) => cell.date === selectedDate) ?? null;
    return match && !match.isPlaceholder ? match : null;
  }, [activePage.cells, selectedDate]);

  useEffect(() => {
    const hasValidSelection =
      selectedDate !== null &&
      activePage.cells.some(
        (cell) => cell.date === selectedDate && isSelectableSleepCell(cell),
      );

    if (!hasValidSelection) {
      setSelectedDate(getDefaultSelectedSleepDate(activePage.cells));
    }
  }, [activePage.cells, selectedDate]);

  useEffect(() => {
    if (!copyStatus) return undefined;
    const timeout = window.setTimeout(() => setCopyStatus(null), 1800);
    return () => window.clearTimeout(timeout);
  }, [copyStatus]);

  async function copyText(label: string, value: string) {
    if (!value) {
      return;
    }

    try {
      await navigator.clipboard.writeText(value);
      setCopyStatus(`${label} copied.`);
    } catch {
      setCopyStatus(`Unable to copy ${label.toLowerCase()}.`);
    }
  }

  async function handleGenerateToken() {
    setIsGeneratingToken(true);
    setActionError(null);

    try {
      const result = await generateSyncToken({});
      setRevealedToken(result.token);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Unable to generate token.",
      );
    } finally {
      setIsGeneratingToken(false);
    }
  }

  async function handleRotateToken() {
    setIsRotatingToken(true);
    setActionError(null);

    try {
      const result = await rotateSyncToken({});
      setRevealedToken(result.token);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Unable to rotate token.",
      );
    } finally {
      setIsRotatingToken(false);
    }
  }

  function handleSelectView(mode: SleepViewMode) {
    setSelectedView(mode);
    setPageOffset(0);
    setSelectedDate(null);
  }

  function handlePageOlder() {
    if (!activePage.canPageOlder) {
      return;
    }

    setPageOffset((currentOffset) => currentOffset + 1);
    setSelectedDate(null);
  }

  function handlePageNewer() {
    if (!activePage.canPageNewer) {
      return;
    }

    setPageOffset((currentOffset) => Math.max(0, currentOffset - 1));
    setSelectedDate(null);
  }

  if (isLoading) {
    return <div className="loading">Loading...</div>;
  }

  if (!isAuthenticated) {
    return null;
  }

  const syncStatus = pageData?.syncStatus ?? null;

  return (
    <div className="app-container">
      <div className="sleep-header-content">
        <div className="sleep-header-topline">
          <div className="averages-header-actions">
            <Link href="/" className="btn-back">
              ← Back
            </Link>
          </div>
          <button className="btn-theme" onClick={toggleTheme} type="button">
            {isDark ? "☀️" : "🌙"}
          </button>
        </div>
        <div className="sleep-header-copy">
          <h1>Sleep</h1>
          <div className="subtitle">
            Sync Apple Health sleep from a daily iPhone Shortcut.
          </div>
        </div>
      </div>

      <section className="sleep-panel">
        <div className="sleep-heatmap-header">
          <div>
            <h3>Sleep History</h3>
            <p className="sleep-panel-copy">{activeViewConfig.copy}</p>
          </div>
          <div className="sleep-legend">
            {LEGEND_BUCKETS.map((bucket) => (
              <div key={bucket} className="sleep-legend-item">
                <span
                  className="sleep-legend-swatch"
                  style={{ background: getSleepBucketColor(bucket, isDark) }}
                />
                <span>{getSleepBucketLabel(bucket)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="sleep-view-toggle">
          {VIEW_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              className={`averages-range-pill${
                selectedView === option.id ? " active" : ""
              }`}
              onClick={() => handleSelectView(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="sleep-pager">
          <button
            type="button"
            className="sleep-pager-button"
            onClick={handlePageOlder}
            disabled={!activePage.canPageOlder}
          >
            Previous
          </button>
          <div className="sleep-pager-title">{activePage.title}</div>
          <button
            type="button"
            className="sleep-pager-button"
            onClick={handlePageNewer}
            disabled={!activePage.canPageNewer}
          >
            Next
          </button>
        </div>

        {!hasSleepHistory ? (
          <div className="averages-empty-state">
            No sleep data has been synced yet. Once the Shortcut posts data,
            this view will populate automatically.
          </div>
        ) : (
          <>
            {selectedView === "180d" ? (
              <>
                <div className="sleep-180d-desktop">
                  <div className="sleep-heatmap-scroll">
                    <div className="sleep-heatmap-shell">
                      <div
                        className="sleep-month-row"
                        style={{
                          gridTemplateColumns: `repeat(${heatmapGrid.columnCount}, 14px)`,
                        }}
                      >
                        {heatmapGrid.monthLabels.map((label) => (
                          <div
                            key={`${label.column}-${label.label}`}
                            className="sleep-month-label"
                            style={{ gridColumn: label.column }}
                          >
                            {label.label}
                          </div>
                        ))}
                      </div>

                      <div className="sleep-grid-frame">
                        <div className="sleep-day-labels">
                          {SLEEP_WEEKDAY_LABELS.map((label) => (
                            <span key={label}>{label}</span>
                          ))}
                        </div>
                        <div
                          className="sleep-heatmap-grid"
                          style={{
                            gridTemplateColumns: `repeat(${heatmapGrid.columnCount}, 14px)`,
                          }}
                        >
                          {heatmapGrid.cells.map((cell) =>
                            cell.isPlaceholder ? (
                              <div
                                key={cell.key}
                                className="sleep-heatmap-cell sleep-heatmap-placeholder"
                              />
                            ) : (
                              <button
                                key={cell.key}
                                type="button"
                                className={`sleep-heatmap-cell ${
                                  selectedDate === cell.date ? "selected" : ""
                                }`}
                                style={{
                                  background: getSleepBucketColor(
                                    cell.bucket,
                                    isDark,
                                  ),
                                }}
                                onClick={() => setSelectedDate(cell.date)}
                                title={getCalendarCellTitle(cell)}
                              />
                            ),
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="sleep-180d-mobile">
                  <div className="sleep-month-stack">
                    {heatmapMonthSections.map((section) => (
                      <div key={section.key} className="sleep-month-section">
                        <div className="sleep-month-section-title">
                          {section.title}
                        </div>
                        <div className="sleep-calendar-weekdays sleep-month-section-weekdays">
                          {section.grid.weekdayLabels.map((label) => (
                            <span key={`${section.key}-${label}`}>{label}</span>
                          ))}
                        </div>
                        <div className="sleep-month-grid sleep-month-section-grid">
                          {section.grid.cells.map((cell) => (
                            <SleepCalendarButton
                              key={cell.key}
                              cell={cell}
                              isDark={isDark}
                              isSelected={selectedDate === cell.date}
                              onSelect={setSelectedDate}
                              showDuration={false}
                            />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            ) : selectedView === "week" ? (
              <div className="sleep-calendar-shell">
                <div className="sleep-calendar-weekdays">
                  {weekGrid.weekdayLabels.map((label) => (
                    <span key={label}>{label}</span>
                  ))}
                </div>
                <div className="sleep-week-grid">
                  {weekGrid.cells.map((cell) => (
                    <SleepCalendarButton
                      key={cell.key}
                      cell={cell}
                      isDark={isDark}
                      isSelected={selectedDate === cell.date}
                      onSelect={setSelectedDate}
                      showDuration
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div className="sleep-calendar-shell">
                <div className="sleep-calendar-weekdays">
                  {monthGrid.weekdayLabels.map((label) => (
                    <span key={label}>{label}</span>
                  ))}
                </div>
                <div className="sleep-month-grid">
                  {monthGrid.cells.map((cell) => (
                    <SleepCalendarButton
                      key={cell.key}
                      cell={cell}
                      isDark={isDark}
                      isSelected={selectedDate === cell.date}
                      onSelect={setSelectedDate}
                      showDuration={false}
                    />
                  ))}
                </div>
              </div>
            )}

            {selectedCell ? (
              <div className="sleep-detail-card">
                <div>
                  <div className="sleep-status-label">Selected Day</div>
                  <div className="sleep-detail-date">
                    {formatSleepDate(selectedCell.date)}
                  </div>
                </div>
                <div>
                  <div className="sleep-status-label">Sleep Duration</div>
                  <div className="sleep-detail-duration">
                    {formatSleepDurationMinutes(selectedCell.totalSleepMinutes)}
                  </div>
                </div>
                <div>
                  <div className="sleep-status-label">Bucket</div>
                  <div className="sleep-detail-duration">
                    {getSleepBucketLabel(selectedCell.bucket)}
                  </div>
                </div>
              </div>
            ) : null}
          </>
        )}
      </section>

      <section className="sleep-panel">
        <div className="sleep-panel-header">
          <div>
            <h3>
              {pageData?.hasActiveSource ? "Shortcut Sync" : "Shortcut Setup"}
            </h3>
            <p className="sleep-panel-copy">
              {pageData?.hasActiveSource
                ? "Your shortcut posts the last 2 wake-up dates into Convex, and overlap keeps nightly corrections idempotent."
                : "Generate a token once, plug it into an iPhone Shortcut, and post nightly sleep samples into Convex."}
            </p>
          </div>
          {pageData?.hasActiveSource ? (
            <button
              type="button"
              className="btn-export"
              onClick={handleRotateToken}
              disabled={isRotatingToken}
            >
              {isRotatingToken ? "Rotating..." : "Rotate Token"}
            </button>
          ) : (
            <button
              type="button"
              className="btn-export"
              onClick={handleGenerateToken}
              disabled={isGeneratingToken}
            >
              {isGeneratingToken ? "Generating..." : "Generate Token"}
            </button>
          )}
        </div>

        {syncStatus ? (
          <div className="sleep-status-grid">
            <div className="sleep-status-card">
              <div className="sleep-status-label">Status</div>
              <div
                className={`sleep-status-value ${
                  syncStatus.isStale
                    ? "sleep-status-stale"
                    : "sleep-status-healthy"
                }`}
              >
                {syncStatus.lastSuccessAt
                  ? syncStatus.isStale
                    ? "Stale"
                    : "Healthy"
                  : "Waiting for first sync"}
              </div>
            </div>
            <div className="sleep-status-card">
              <div className="sleep-status-label">Last Success</div>
              <div className="sleep-status-value">
                {formatSyncTimestamp(syncStatus.lastSuccessAt)}
              </div>
            </div>
            <div className="sleep-status-card">
              <div className="sleep-status-label">Latest Wake-Up Date</div>
              <div className="sleep-status-value">
                {syncStatus.latestNightDate
                  ? formatSleepDate(syncStatus.latestNightDate)
                  : "No sleep nights yet"}
              </div>
            </div>
            <div className="sleep-status-card">
              <div className="sleep-status-label">Token Preview</div>
              <div className="sleep-status-value sleep-token-preview">
                {syncStatus.tokenPreview}
              </div>
            </div>
            <div className="sleep-status-card">
              <div className="sleep-status-label">Last Attempt</div>
              <div className="sleep-status-value">
                {formatSyncTimestamp(syncStatus.lastAttemptAt)}
              </div>
            </div>
            <div className="sleep-status-card">
              <div className="sleep-status-label">Window Size</div>
              <div className="sleep-status-value">
                {syncStatus.lastWindowDays
                  ? `${syncStatus.lastWindowDays} days`
                  : "Not synced yet"}
              </div>
            </div>
          </div>
        ) : null}

        {syncStatus?.lastError ? (
          <div className="sleep-inline-error">{syncStatus.lastError}</div>
        ) : null}
        {actionError ? (
          <div className="sleep-inline-error">{actionError}</div>
        ) : null}
        {copyStatus ? (
          <div className="sleep-inline-note">{copyStatus}</div>
        ) : null}

        <div className="sleep-config-grid">
          <div className="sleep-config-card">
            <div className="sleep-config-label">Webhook URL</div>
            <div className="sleep-config-value">
              {webhookUrl || "Unavailable"}
            </div>
            <button
              type="button"
              className="btn-export"
              onClick={() => copyText("Webhook URL", webhookUrl)}
              disabled={!webhookUrl}
            >
              Copy URL
            </button>
          </div>

          <div className="sleep-config-card">
            <div className="sleep-config-label">
              {revealedToken ? "Current Token" : "Token Access"}
            </div>
            {revealedToken ? (
              <>
                <div className="sleep-config-value sleep-secret-value">
                  {revealedToken}
                </div>
                <button
                  type="button"
                  className="btn-export"
                  onClick={() => copyText("Token", revealedToken)}
                >
                  Copy Token
                </button>
              </>
            ) : pageData?.hasActiveSource ? (
              <div className="sleep-token-note">
                Full tokens are shown only once. Rotate the token if you need a
                new value for Shortcuts.
              </div>
            ) : (
              <div className="sleep-token-note">
                Generate a token to reveal the value you will paste into the
                Shortcut Authorization header.
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="sleep-panel">
        <div className="sleep-shortcut-card">
          <h4>Shortcut Outline</h4>
          <ol className="sleep-shortcut-steps">
            {SHORTCUT_STEPS.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
          <div className="sleep-shortcut-note">
            Use wake-up date ownership for overnight sessions and send only the
            last 2 days on the daily automation.
          </div>
        </div>
      </section>
    </div>
  );
}

import { useMemo, useState, type PointerEvent } from "react";
import {
  Banknote,
  CreditCard,
  Fuel,
  Landmark,
  Target,
  type LucideIcon,
  PiggyBank,
  Utensils,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type {
  FinancialCategory,
  FinancialDashboardSummary,
} from "@/lib/local-db";
import { cn } from "@/lib/utils";
import type { FinancialConnection } from "@/types/database";

type FinancialDashboardProps = {
  summary?: FinancialDashboardSummary;
  agentName: string;
  connections: FinancialConnection[];
  isConnectingBank: boolean;
  onConnectBank: () => void;
  onStartGoalChat: () => void;
};

const categoryIcons: Partial<Record<FinancialCategory, LucideIcon>> = {
  subscriptions: CreditCard,
  eating_out: Utensils,
  gas: Fuel,
  groceries: PiggyBank,
};

const chartFrame = {
  width: 320,
  height: 176,
  plotLeft: 20,
  plotTop: 18,
  plotWidth: 286,
  plotHeight: 118,
};

export function FinancialDashboard({
  summary,
  agentName,
  connections,
  isConnectingBank,
  onConnectBank,
  onStartGoalChat,
}: FinancialDashboardProps) {
  if (!summary) {
    return (
      <Card className="rounded-lg">
        <CardContent className="p-4 text-sm text-muted-foreground">
          Loading financial dashboard...
        </CardContent>
      </Card>
    );
  }

  const featuredCategories = summary.categories.slice(0, 4);
  const hasTarget = summary.monthlyTargetSpend > 0;
  const spendStatus = getSpendPaceStatus(summary);
  const activeBankConnections = connections.filter(
    (connection) =>
      connection.status === "active" && connection.provider !== "csv",
  );
  const hasActiveBankConnection = activeBankConnections.length > 0;

  return (
    <div className="grid gap-3">
      {!hasActiveBankConnection ? (
        <div className="rounded-lg border border-sky-200 bg-sky-50 p-4">
          <div className="flex items-start gap-3">
            <div className="grid h-9 w-9 flex-none place-items-center rounded-md bg-white text-sky-700 shadow-sm">
              <Landmark className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-sky-950">
                The CFO can help you better if you connect your bank.
              </p>
              <p className="mt-1 text-xs leading-5 text-sky-800">
                Transactions stay local on this device; connection status can
                sync across devices.
              </p>
              <Button
                type="button"
                size="sm"
                className="mt-3"
                disabled={isConnectingBank}
                onClick={onConnectBank}
              >
                <Landmark className="h-4 w-4" aria-hidden="true" />
                {isConnectingBank ? "Connecting..." : "Connect bank"}
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {!summary.hasFinancialGoals ? (
        <div className="rounded-lg border border-violet-200 bg-violet-50 p-4">
          <div className="flex items-start gap-3">
            <div className="grid h-9 w-9 flex-none place-items-center rounded-md bg-white text-violet-700 shadow-sm">
              <Target className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-violet-950">
                {agentName} needs your monthly spending goals.
              </p>
              <p className="mt-1 text-xs leading-5 text-violet-800">
                Set an overall target or a category target like eating out,
                subscriptions, gas, or groceries.
              </p>
              <Button
                type="button"
                size="sm"
                className="mt-3"
                onClick={onStartGoalChat}
              >
                <Target className="h-4 w-4" aria-hidden="true" />
                Set goal in chat
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {hasActiveBankConnection ? (
        <>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
            <div className="flex items-start gap-3">
              <div className="grid h-9 w-9 flex-none place-items-center rounded-md bg-white text-emerald-700 shadow-sm">
                <Landmark className="h-4 w-4" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-emerald-950">
                  Connected banks
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {activeBankConnections.map((connection) => (
                    <span
                      key={connection.id}
                      className="rounded-md border border-emerald-200 bg-white px-2.5 py-1 text-xs font-medium text-emerald-900"
                    >
                      {connection.institution_name ?? "Connected bank"}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="w-full justify-center border-emerald-200 bg-white"
            disabled={isConnectingBank}
            onClick={onConnectBank}
          >
            <Landmark className="h-4 w-4" aria-hidden="true" />
            {isConnectingBank ? "Connecting..." : "Connect another bank"}
          </Button>
        </>
      ) : null}

      <Card className="rounded-lg">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <CardTitle className="text-sm">Monthly spend</CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                {summary.transactionCount} local transactions this month
              </p>
            </div>
            <div className="text-right">
              <div className="flex flex-wrap items-baseline justify-end gap-x-2 gap-y-1">
                <p className="text-lg font-semibold text-foreground">
                  {formatCurrency(summary.monthlySpend)}
                </p>
                <span
                  className={cn(
                    "text-xs font-semibold",
                    spendStatus.tone === "good"
                      ? "text-emerald-600"
                      : spendStatus.tone === "bad"
                        ? "text-red-600"
                        : "text-slate-500",
                  )}
                >
                  {spendStatus.label}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {hasTarget
                  ? `${formatCurrency(summary.monthlyTargetSpend)} target`
                  : "No target set"}
              </p>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <MonthlySpendChart summary={summary} />
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-3">
        {featuredCategories.map((category) => {
          const Icon = categoryIcons[category.category] ?? Banknote;
          const targetPercent = category.target
            ? Math.min(100, (category.spent / category.target) * 100)
            : 0;

          return (
            <Card key={category.category} className="rounded-lg">
              <CardContent className="p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="grid h-8 w-8 place-items-center rounded-md bg-slate-100 text-primary">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {category.transactionCount}
                  </p>
                </div>
                <p className="mt-3 text-xs font-medium text-muted-foreground">
                  {category.label}
                </p>
                <p className="mt-1 truncate text-base font-semibold text-foreground">
                  {formatCurrency(category.spent)}
                </p>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={cn(
                      "h-full rounded-full",
                      category.target && category.spent > category.target
                        ? "bg-amber-500"
                        : "bg-primary",
                    )}
                    style={{ width: `${targetPercent}%` }}
                  />
                </div>
                <p className="mt-2 truncate text-xs text-muted-foreground">
                  {category.target
                    ? `${formatCurrency(category.target)} target`
                    : "No target"}
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function MonthlySpendChart({
  summary,
}: {
  summary: FinancialDashboardSummary;
}) {
  const paths = useMemo(() => buildChartPaths(summary), [summary]);
  const labels = useMemo(() => buildChartDateLabels(summary), [summary]);
  const [hoverDay, setHoverDay] = useState<number | null>(null);
  const hoverPoint = useMemo(
    () => (hoverDay ? buildChartHoverPoint(summary, hoverDay) : null),
    [hoverDay, summary],
  );

  function handlePointerMove(event: PointerEvent<SVGSVGElement>) {
    const bounds = event.currentTarget.getBoundingClientRect();
    const svgX =
      ((event.clientX - bounds.left) / bounds.width) * chartFrame.width;
    const day = getDayFromChartX(svgX, summary.daysInMonth);

    setHoverDay(Math.min(day, summary.currentDay));
  }

  return (
    <div className="relative h-44 overflow-hidden rounded-md border border-slate-200 bg-white">
      <svg
        className="h-full w-full"
        role="img"
        aria-label="Current monthly spending against historical average spend"
        viewBox="0 0 320 176"
        preserveAspectRatio="none"
        onPointerLeave={() => setHoverDay(null)}
        onPointerMove={handlePointerMove}
      >
        <path
          d="M 20 28 H 306 M 20 78 H 306 M 20 128 H 306"
          fill="none"
          stroke="rgb(226 232 240)"
          strokeWidth="1"
        />
        {paths.historicalAverage ? (
          <path
            d={paths.historicalAverage}
            fill="none"
            stroke="rgb(148 163 184)"
            strokeDasharray="5 5"
            strokeLinecap="round"
            strokeWidth="2"
            opacity="0.55"
          />
        ) : null}
        {paths.actual ? (
          <path
            d={paths.actual}
            fill="none"
            stroke="hsl(var(--primary))"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3"
          />
        ) : null}
        {hoverPoint ? (
          <g>
            <path
              d={`M ${hoverPoint.x.toFixed(1)} ${chartFrame.plotTop} V ${
                chartFrame.plotTop + chartFrame.plotHeight
              }`}
              fill="none"
              stroke="rgb(148 163 184)"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
            <circle
              cx={hoverPoint.x}
              cy={hoverPoint.y}
              fill="hsl(var(--primary))"
              r="4"
              stroke="white"
              strokeWidth="2"
            />
          </g>
        ) : null}
      </svg>
      {hoverPoint ? (
        <div
          className="pointer-events-none absolute top-3 z-10 min-w-32 rounded-md border border-slate-200 bg-white px-2.5 py-2 text-xs shadow-md"
          style={{ left: `${hoverPoint.tooltipXPercent}%` }}
        >
          <p className="font-semibold text-foreground">Day {hoverPoint.day}</p>
          <p className="mt-1 text-muted-foreground">
            Day spend:{" "}
            <span className="font-medium text-foreground">
              {formatCurrency(hoverPoint.daySpend)}
            </span>
          </p>
          <p className="mt-0.5 text-muted-foreground">
            Month to date:{" "}
            <span className="font-medium text-foreground">
              {formatCurrency(hoverPoint.actual)}
            </span>
          </p>
          {summary.historicalMonthCount > 0 ? (
            <p className="mt-0.5 text-muted-foreground">
              Historical avg: {formatCurrency(hoverPoint.historicalAverage)}
            </p>
          ) : null}
        </div>
      ) : null}
      <div className="pointer-events-none absolute inset-x-0 bottom-2 h-4 text-[10px] font-medium text-slate-500">
        {labels.map((label) => (
          <span
            key={label.day}
            className="absolute -translate-x-1/2 whitespace-nowrap"
            style={{ left: `${label.xPercent}%` }}
          >
            {label.text}
          </span>
        ))}
      </div>
      {!summary.hasLocalTransactions ? (
        <div className="absolute inset-0 grid place-items-center bg-white/70 px-6 text-center">
          <p className="text-sm font-medium text-slate-700">
            No local transactions yet.
          </p>
        </div>
      ) : null}
    </div>
  );
}

function buildChartPaths(summary: FinancialDashboardSummary) {
  const maxValue = getChartMaxValue(summary);

  function buildPath(key: "actual" | "historicalAverage") {
    const visibleDays =
      key === "actual"
        ? summary.dailySpend.slice(0, summary.currentDay)
        : summary.dailySpend;
    const points = visibleDays.map((point) => {
      const x = getChartSvgX(point.day, summary.daysInMonth);
      const y = getChartSvgY(point[key], maxValue);

      return `${point.day === visibleDays[0]?.day ? "M" : "L"} ${x.toFixed(
        1,
      )} ${y.toFixed(1)}`;
    });

    return points.join(" ");
  }

  return {
    actual: summary.dailySpend.length ? buildPath("actual") : "",
    historicalAverage:
      summary.historicalMonthCount > 0 && summary.dailySpend.length
        ? buildPath("historicalAverage")
        : "",
  };
}

function buildChartHoverPoint(summary: FinancialDashboardSummary, day: number) {
  const point = summary.dailySpend[Math.max(0, day - 1)];
  const previousPoint = summary.dailySpend[Math.max(0, day - 2)];
  const x = getChartSvgX(day, summary.daysInMonth);
  const y = getChartSvgY(point?.actual ?? 0, getChartMaxValue(summary));
  const xPercent = (x / chartFrame.width) * 100;

  return {
    day,
    actual: point?.actual ?? 0,
    daySpend: Math.max((point?.actual ?? 0) - (previousPoint?.actual ?? 0), 0),
    historicalAverage: point?.historicalAverage ?? 0,
    x,
    y,
    tooltipXPercent: xPercent > 70 ? xPercent - 31 : xPercent + 2,
  };
}

function buildChartDateLabels(summary: FinancialDashboardSummary) {
  const labelDays = Array.from(new Set([1, 15, summary.daysInMonth])).filter(
    (day) => day <= summary.daysInMonth,
  );

  return labelDays.map((day) => ({
    day,
    text: `${day}`,
    xPercent: (getChartSvgX(day, summary.daysInMonth) / chartFrame.width) * 100,
  }));
}

function getSpendPaceStatus(summary: FinancialDashboardSummary) {
  const currentPoint = summary.dailySpend[Math.max(0, summary.currentDay - 1)];
  const actualMonthToDate = currentPoint?.actual ?? summary.monthlySpend;
  const historicalMonthToDate = currentPoint?.historicalAverage ?? 0;
  const historicalMonthAverage =
    summary.dailySpend[summary.dailySpend.length - 1]?.historicalAverage ?? 0;
  const hasTarget = summary.monthlyTargetSpend > 0;
  const hasHistoricalPattern =
    summary.historicalMonthCount > 0 && historicalMonthAverage > 0;
  const expectedSpend = getExpectedSpendThroughToday({
    summary,
    historicalMonthToDate,
    historicalMonthAverage,
    hasTarget,
    hasHistoricalPattern,
  });

  if (!hasTarget && !hasHistoricalPattern) {
    return { label: "no benchmark", tone: "neutral" as const };
  }

  if (actualMonthToDate <= expectedSpend * 1.05) {
    return {
      label: hasTarget ? "on track" : "below typical",
      tone: "good" as const,
    };
  }

  return {
    label: hasTarget ? "over budget" : "above typical",
    tone: "bad" as const,
  };
}

function getExpectedSpendThroughToday({
  summary,
  historicalMonthToDate,
  historicalMonthAverage,
  hasTarget,
  hasHistoricalPattern,
}: {
  summary: FinancialDashboardSummary;
  historicalMonthToDate: number;
  historicalMonthAverage: number;
  hasTarget: boolean;
  hasHistoricalPattern: boolean;
}) {
  if (hasTarget && hasHistoricalPattern) {
    const historicalPace =
      historicalMonthAverage > 0
        ? historicalMonthToDate / historicalMonthAverage
        : summary.currentDay / summary.daysInMonth;

    return Math.min(
      summary.monthlyTargetSpend,
      summary.monthlyTargetSpend * historicalPace,
    );
  }

  if (hasTarget) {
    return (
      summary.monthlyTargetSpend * (summary.currentDay / summary.daysInMonth)
    );
  }

  if (hasHistoricalPattern) {
    return historicalMonthToDate;
  }

  return Number.POSITIVE_INFINITY;
}

function getDayFromChartX(x: number, daysInMonth: number) {
  const clampedX = Math.min(
    Math.max(x, chartFrame.plotLeft),
    chartFrame.plotLeft + chartFrame.plotWidth,
  );
  const ratio =
    daysInMonth === 1
      ? 0
      : (clampedX - chartFrame.plotLeft) / chartFrame.plotWidth;

  return Math.min(
    daysInMonth,
    Math.max(1, Math.round(ratio * (daysInMonth - 1)) + 1),
  );
}

function getChartSvgX(day: number, daysInMonth: number) {
  if (daysInMonth === 1) return chartFrame.plotLeft;
  return (
    chartFrame.plotLeft + ((day - 1) / (daysInMonth - 1)) * chartFrame.plotWidth
  );
}

function getChartSvgY(value: number, maxValue: number) {
  return (
    chartFrame.plotTop +
    chartFrame.plotHeight -
    (value / maxValue) * chartFrame.plotHeight
  );
}

function getChartMaxValue(summary: FinancialDashboardSummary) {
  return Math.max(
    summary.monthlySpend,
    ...summary.dailySpend.map((point) => point.historicalAverage),
    1,
  );
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

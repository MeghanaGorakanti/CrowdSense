import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3, Info, ThumbsUp, TriangleAlert } from "lucide-react";
import {
  CROWD_LEVELS,
  LEVEL_COLOR,
  type CrowdLevel,
  type HourlyPoint,
  type PredictResponse,
  type VerdictBasis,
} from "@/lib/types";

// Series styling — one consistent visual language across both hourly charts.
const SERIES = {
  actual: { name: "This place (real estimates)", color: "#0f766e" },
  similar: { name: "Similar places (real estimates)", color: "#2563eb" },
  expected: { name: "AI expectation (not observed)", color: "#9ca3af" },
} as const;

const BASIS_LABEL: Record<VerdictBasis, string> = {
  actual: "this place's real estimates",
  similar: "similar places' real estimates",
  ai_expected: "the AI expectation (not observed)",
};

const SCORE_LEVEL: Record<number, CrowdLevel> = { 1: "Low", 2: "Medium", 3: "High", 4: "Very High" };
const levelTick = (v: number) => SCORE_LEVEL[v] ?? "";
const hh = (h: number) => `${String(h).padStart(2, "0")}:00`;
const levelOf = (score: number): CrowdLevel => SCORE_LEVEL[Math.min(4, Math.max(1, Math.round(score)))];

type Row = HourlyPoint & { label: string };

function describe(value: number | null, count?: number): string {
  if (value == null) return "No data";
  return `${levelOf(value)} (avg ${value}${count ? `, ${count} ${count === 1 ? "estimate" : "estimates"}` : ""})`;
}

// Tooltip shows all three sources for the hour and says "No data" for a missing series —
// a gap is never presented as an empty (zero) crowd.
function HourTooltip({ active, payload }: { active?: boolean; payload?: { payload: Row }[] }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-md border border-border bg-card px-3 py-2 text-xs shadow-sm" data-testid="chart-tooltip">
      <p className="font-bold mb-1">{p.label}</p>
      <p style={{ color: SERIES.actual.color }}>This place: {describe(p.actual, p.actual_count)}</p>
      <p style={{ color: SERIES.similar.color }}>Similar places: {describe(p.similar, p.similar_count)}</p>
      <p className="text-muted-foreground">AI expectation: {describe(p.expected)}</p>
    </div>
  );
}

function Highlights({ quiet, busy }: { quiet: number | null; busy: number | null }) {
  return (
    <>
      {quiet != null && (
        <ReferenceArea
          x1={hh(quiet)}
          x2={hh(quiet)}
          fill="#16a34a"
          fillOpacity={0.12}
          stroke="#16a34a"
          strokeDasharray="3 3"
          label={{ value: "Best time", position: "insideTop", fontSize: 10, fill: "#15803d" }}
        />
      )}
      {busy != null && (
        <ReferenceArea
          x1={hh(busy)}
          x2={hh(busy)}
          fill="#dc2626"
          fillOpacity={0.1}
          stroke="#dc2626"
          strokeDasharray="3 3"
          label={{ value: "Avoid", position: "insideTop", fontSize: 10, fill: "#b91c1c" }}
        />
      )}
    </>
  );
}

function SeriesLegend({ hasSimilar, hasExpected, line }: { hasSimilar: boolean; hasExpected: boolean; line?: boolean }) {
  const item = (color: string, label: string, dash?: string) => (
    <span className="inline-flex items-center gap-1.5">
      {line ? (
        <svg width="22" height="8" aria-hidden="true">
          <line x1="0" y1="4" x2="22" y2="4" stroke={color} strokeWidth="2.5" strokeDasharray={dash} />
        </svg>
      ) : (
        <span className="inline-block w-3 h-3 rounded-sm" style={{ background: color, opacity: dash ? 0.45 : 1 }} />
      )}
      {label}
    </span>
  );
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-3 text-xs text-muted-foreground" data-testid="chart-series-legend">
      {item(SERIES.actual.color, SERIES.actual.name)}
      {hasSimilar && item(SERIES.similar.color, SERIES.similar.name, line ? "6 4" : "x")}
      {hasExpected && item(SERIES.expected.color, SERIES.expected.name, line ? "2 4" : "x")}
    </div>
  );
}

function SourceNotes({ result }: { result: PredictResponse }) {
  const i = result.insights;
  return (
    <ul className="mt-3 grid gap-1.5 text-xs text-muted-foreground" data-testid="chart-source-notes">
      <li className="flex gap-2 items-start">
        <span className="level-dot mt-1 shrink-0" style={{ background: SERIES.actual.color }} />
        <span>
          <strong className="text-foreground">This place:</strong> {i.total_estimates} real{" "}
          {i.total_estimates === 1 ? "estimate" : "estimates"} recorded for {result.location_name}.
        </span>
      </li>
      <li className="flex gap-2 items-start" data-testid="chart-similar-note">
        <span className="level-dot mt-1 shrink-0" style={{ background: SERIES.similar.color }} />
        <span>
          <strong className="text-foreground">Similar places:</strong> {i.similar_note}
        </span>
      </li>
      <li className="flex gap-2 items-start" data-testid="chart-expected-note">
        <span className="level-dot mt-1 shrink-0" style={{ background: SERIES.expected.color }} />
        <span>
          <strong className="text-foreground">AI expectation:</strong> {i.expected_note}
        </span>
      </li>
      <li>Hours without data are left empty — they are never counted as zero crowd.</li>
    </ul>
  );
}

export function PredictionCharts({ result }: { result: PredictResponse }) {
  const { insights, location_name } = result;
  const rows: Row[] = insights.hourly.map((p) => ({ ...p, label: hh(p.hour) }));
  const distribution = insights.distribution.filter((d) => d.count > 0);
  const hasSimilar = rows.some((r) => r.similar != null);
  const hasExpected = rows.some((r) => r.expected != null);

  return (
    <section className="mt-10" data-testid="prediction-charts">
      <span className="page-kicker">
        <BarChart3 size={14} />
        CROWD PATTERNS FOR {location_name.toUpperCase()}
      </span>

      <div
        className={`mt-3 rounded-lg border p-4 flex items-start gap-3 ${
          insights.verdict_basis ? "border-primary/40 bg-secondary" : "border-border bg-muted"
        }`}
        data-testid="chart-verdict"
      >
        {insights.verdict_basis ? (
          <ThumbsUp size={18} className="text-primary shrink-0 mt-0.5" />
        ) : (
          <Info size={18} className="text-muted-foreground shrink-0 mt-0.5" />
        )}
        <div>
          <p className="font-semibold text-sm">{insights.verdict}</p>
          {insights.verdict_basis && insights.verdict_basis !== "actual" && (
            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5" data-testid="chart-verdict-caveat">
              <TriangleAlert size={12} />
              Uses {BASIS_LABEL[insights.verdict_basis]} because this place does not yet have real
              estimates at different hours with different levels.
            </p>
          )}
        </div>
      </div>

      <SourceNotes result={result} />

      <div className="chart-grid">
        <div className="chart-card chart-wide" data-testid="chart-hourly-bar">
          <h3>Crowd level by hour of day</h3>
          <p className="text-xs text-muted-foreground mt-1">
            Teal bars are coloured by level (green → red). Blue = similar places. Grey = AI expectation.
          </p>
          <SeriesLegend hasSimilar={hasSimilar} hasExpected={hasExpected} />
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={rows} margin={{ top: 22, right: 8, left: 0, bottom: 8 }} barCategoryGap="12%">
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <Highlights quiet={insights.quiet_hour} busy={insights.busy_hour} />
                <XAxis dataKey="label" fontSize={10} interval={2} tickFormatter={(l: string) => l.slice(0, 2)} height={36} label={{ value: "Hour of day", position: "insideBottom", offset: -2, fontSize: 11 }} />
                <YAxis domain={[0, 4]} ticks={[1, 2, 3, 4]} tickFormatter={levelTick} fontSize={11} width={68} />
                <Tooltip content={<HourTooltip />} cursor={{ fill: "rgba(15,118,110,0.06)" }} />
                <Bar dataKey="actual" name={SERIES.actual.name} fill={SERIES.actual.color} radius={[3, 3, 0, 0]}>
                  {rows.map((r) => (
                    <Cell key={r.hour} fill={r.actual != null ? LEVEL_COLOR[levelOf(r.actual)] : "transparent"} />
                  ))}
                </Bar>
                {hasSimilar && (
                  <Bar dataKey="similar" name={SERIES.similar.name} fill={SERIES.similar.color} fillOpacity={0.55} radius={[3, 3, 0, 0]} />
                )}
                {hasExpected && (
                  <Bar
                    dataKey="expected"
                    name={SERIES.expected.name}
                    fill={SERIES.expected.color}
                    fillOpacity={0.3}
                    stroke={SERIES.expected.color}
                    strokeDasharray="3 2"
                    radius={[3, 3, 0, 0]}
                  />
                )}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="chart-card chart-wide" data-testid="chart-day-line">
          <h3>Crowd trend through the day</h3>
          <p className="text-xs text-muted-foreground mt-1">
            Solid = real estimates for this place · dashed = similar places · dotted = AI expectation.
            Lines break where there is no data.
          </p>
          <SeriesLegend hasSimilar={hasSimilar} hasExpected={hasExpected} line />
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={rows} margin={{ top: 22, right: 12, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" />
                <Highlights quiet={insights.quiet_hour} busy={insights.busy_hour} />
                <XAxis dataKey="label" fontSize={10} interval={2} tickFormatter={(l: string) => l.slice(0, 2)} height={36} label={{ value: "Hour of day", position: "insideBottom", offset: -2, fontSize: 11 }} />
                <YAxis domain={[0.5, 4.5]} ticks={[1, 2, 3, 4]} tickFormatter={levelTick} fontSize={11} width={68} />
                <Tooltip content={<HourTooltip />} />
                {hasExpected && (
                  <Line
                    type="monotone"
                    dataKey="expected"
                    name={SERIES.expected.name}
                    stroke={SERIES.expected.color}
                    strokeWidth={2}
                    strokeDasharray="2 4"
                    dot={false}
                    connectNulls={false}
                  />
                )}
                {hasSimilar && (
                  <Line
                    type="monotone"
                    dataKey="similar"
                    name={SERIES.similar.name}
                    stroke={SERIES.similar.color}
                    strokeWidth={2}
                    strokeDasharray="6 4"
                    dot={{ r: 3 }}
                    connectNulls={false}
                  />
                )}
                <Line
                  type="monotone"
                  dataKey="actual"
                  name={SERIES.actual.name}
                  stroke={SERIES.actual.color}
                  strokeWidth={2.5}
                  connectNulls={false}
                  dot={(props: { cx?: number; cy?: number; index?: number; payload?: Row }) =>
                    props.payload?.actual != null && props.cx != null && props.cy != null ? (
                      <circle
                        key={`a-${props.index}`}
                        cx={props.cx}
                        cy={props.cy}
                        r={5.5}
                        fill={LEVEL_COLOR[levelOf(props.payload.actual)]}
                        stroke="#fff"
                        strokeWidth={1.5}
                      />
                    ) : (
                      <g key={`a-${props.index}`} />
                    )
                  }
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="chart-card" data-testid="chart-level-donut">
          <h3>Crowd level distribution — this place</h3>
          <p className="text-xs text-muted-foreground mt-1">
            Share of the {insights.total_estimates} real {insights.total_estimates === 1 ? "estimate" : "estimates"} by level
          </p>
          <div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={distribution}
                  dataKey="count"
                  nameKey="crowd_level"
                  innerRadius="55%"
                  outerRadius="80%"
                  paddingAngle={distribution.length > 1 ? 2 : 0}
                  stroke={distribution.length > 1 ? "#fff" : "none"}
                >
                  {distribution.map((d) => (
                    <Cell key={d.crowd_level} fill={LEVEL_COLOR[d.crowd_level]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: number, name: string) => [
                    `${value} of ${insights.total_estimates} (${Math.round((value / insights.total_estimates) * 100)}%)`,
                    name,
                  ]}
                />
                <Legend verticalAlign="bottom" wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="chart-card" data-testid="chart-color-key">
          <h3>Colour key</h3>
          <div className="grid gap-3 mt-4 text-sm" data-testid="chart-color-legend">
            {CROWD_LEVELS.map((l) => (
              <span key={l} className="inline-flex items-center gap-2.5">
                <span className="level-dot" style={{ background: LEVEL_COLOR[l], width: 14, height: 14 }} /> {l}
              </span>
            ))}
            <span className="inline-flex items-center gap-2.5 mt-2 text-xs text-muted-foreground">
              <span className="inline-block w-4 h-3 rounded-sm border border-dashed border-green-600 bg-green-600/15" />
              Best time (quietest hour)
            </span>
            <span className="inline-flex items-center gap-2.5 text-xs text-muted-foreground">
              <span className="inline-block w-4 h-3 rounded-sm border border-dashed border-red-600 bg-red-600/10" />
              Avoid (busiest hour)
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

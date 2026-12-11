// Hand-written mirrors of the Pydantic models in backend/models/app_models.py.
// Nothing infers across the Python boundary — keep both sides in sync in the same edit.

export interface SessionUser {
  id: string;
  email: string;
  display_name: string;
}

export interface MeResponse {
  user: SessionUser | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
}

export interface LocationItem {
  id: string;
  name: string;
  city: string;
  address: string;
  category_id: string;
}

export interface LocationsResponse {
  categories: Category[];
  locations: LocationItem[];
}

export type FeedbackCategory =
  | "Prediction Accuracy"
  | "Website Issue"
  | "Camera Issue"
  | "General Feedback";

export const FEEDBACK_CATEGORIES: FeedbackCategory[] = [
  "Prediction Accuracy",
  "Website Issue",
  "Camera Issue",
  "General Feedback",
];

export interface FeedbackResponse {
  id: string;
  created_at: string;
}

export type CrowdLevel = "Low" | "Medium" | "High" | "Very High";

export const CROWD_LEVELS: CrowdLevel[] = ["Low", "Medium", "High", "Very High"];

// Green → Yellow → Orange → Red, shared by badges and every chart.
export const LEVEL_COLOR: Record<CrowdLevel, string> = {
  Low: "#16a34a",
  Medium: "#eab308",
  High: "#f97316",
  "Very High": "#dc2626",
};

// One hour (0-23). null = NO DATA for that series — never treated as zero.
export interface HourlyPoint {
  hour: number;
  actual: number | null;
  actual_count: number;
  similar: number | null;
  similar_count: number;
  expected: number | null;
}

export interface LevelCount {
  crowd_level: CrowdLevel;
  count: number;
}

export type VerdictBasis = "actual" | "similar" | "ai_expected";

export interface LocationInsights {
  total_estimates: number;
  similar_estimates: number;
  similar_places: number;
  category_name: string | null;
  hourly: HourlyPoint[];
  distribution: LevelCount[];
  quiet_hour: number | null;
  busy_hour: number | null;
  verdict_basis: VerdictBasis | null;
  verdict: string;
  similar_note: string;
  expected_note: string;
}

export interface PredictResponse {
  id: string;
  crowd_level: CrowdLevel;
  scene: string;
  summary: string;
  disclaimer: string;
  source: string;
  analyzed_at: string;
  location_name: string;
  local_time: string;
  crowd_count_min: number | null;
  crowd_count_max: number | null;
  crowd_count_note: string;
  crowd_percentage: number | null;
  crowd_percentage_note: string;
  insights: LocationInsights;
}

export type Role = 'coach' | 'athlete';

export type Profile = {
  id: string;
  role: Role;
  full_name: string;
  email: string;
  push_token: string | null;
};

export type Athlete = {
  id: string;
  coach_id: string;
  user_id: string | null;
  full_name: string;
  email: string;
  weight_class: string | null;
  school: string | null;
  grade: string | null;
  goal: string | null;
  notes: string | null;
  created_at: string;
};

export type PlanCategory = 'workout' | 'weekly' | 'strength' | 'wrestling' | 'conditioning' | 'meal' | 'recovery';

export const CATEGORIES: { key: PlanCategory; label: string; icon: string }[] = [
  { key: 'workout', label: 'Daily workout', icon: 'barbell-outline' },
  { key: 'weekly', label: 'Weekly schedule', icon: 'calendar-outline' },
  { key: 'strength', label: 'Strength', icon: 'fitness-outline' },
  { key: 'wrestling', label: 'Wrestling', icon: 'body-outline' },
  { key: 'conditioning', label: 'Conditioning', icon: 'pulse-outline' },
  { key: 'meal', label: 'Meal plan', icon: 'nutrition-outline' },
  { key: 'recovery', label: 'Recovery', icon: 'bed-outline' },
];

export const TRAINING: PlanCategory[] = ['workout', 'weekly', 'strength', 'wrestling', 'conditioning'];

export const categoryLabel = (c: string) => CATEGORIES.find((x) => x.key === c)?.label ?? c;
export const categoryIcon = (c: string) => CATEGORIES.find((x) => x.key === c)?.icon ?? 'document-outline';

/** options: approved swaps the athlete can pick instead (e.g. turkey or salmon for chicken). */
export type PlanItem = { name: string; detail: string; options?: string[] };
export type PlanSection = { title: string; day: string; items: PlanItem[] };

export type Plan = {
  id: string;
  coach_id: string;
  athlete_id: string | null;
  source_plan_id: string | null;
  title: string;
  category: PlanCategory;
  description: string | null;
  sections: PlanSection[];
  is_template: boolean;
  status: 'draft' | 'active' | 'archived';
  start_date: string | null;
  assigned_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Checkin = {
  id: string;
  athlete_id: string;
  checkin_date: string;
  am_weight: number | null;
  pm_weight: number | null;
  p1_pre: number | null;
  p1_post: number | null;
  p2_pre: number | null;
  p2_post: number | null;
  notes: string | null;
  coach_note: string | null;
  coach_note_at: string | null;
  created_at: string;
};

export type Competition = {
  id: string;
  coach_id: string;
  athlete_id: string | null;
  name: string;
  comp_date: string;
  location: string | null;
  weight_class: string | null;
  weigh_in_at: string | null;
  notes: string | null;
  created_by?: string | null;
};

export type Message = {
  id: string;
  coach_id: string;
  subject: string | null;
  body: string;
  created_at: string;
};

export type Completion = {
  id: string;
  plan_id: string;
  athlete_id: string;
  section_index: number;
  completed_on: string;
};

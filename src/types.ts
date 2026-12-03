export type NavTab = 'overview' | 'operations' | 'schema' | 'sql-lab' | 'viva';

export interface DashboardData {
  kpis: {
    total_members: number;
    active_subscriptions: number;
    active_mrr: number;
    nov_revenue: number;
    total_settled_revenue: number;
    at_risk_count: number;
    equipment_attention_count: number;
  };
  monthlyRevenue: Array<{
    billing_month: string;
    month_total: number;
    invoice_count: number;
  }>;
  revenueByPlan: Array<{
    plan_name: string;
    tier_level: string;
    monthly_fee: number;
    active_subscribers: number;
    total_revenue: number;
  }>;
  peakHours: Array<{
    hour_24: string;
    hour_label: string;
    visits: number;
  }>;
  trainerWorkload: Array<{
    trainer_id: number;
    trainer_name: string;
    specialization: string;
    trainer_status: string;
    hourly_rate: number;
    active_clients: number;
    completed_sessions: number;
    scheduled_sessions: number;
  }>;
  churnRisk: Array<{
    member_id: number;
    member_name: string;
    email: string;
    phone: string;
    plan_name: string;
    end_date: string;
    days_until_expiry: number;
    last_visit_date: string | null;
    days_since_last_visit: number;
    risk_reason: string;
  }>;
  zoneDistribution: Array<{
    zone: string;
    check_ins: number;
    unique_members: number;
  }>;
}

export interface MemberRow {
  member_id: number;
  full_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  gender: string;
  emergency_contact: string;
  joined_date: string;
  member_status: 'Active' | 'Paused' | 'Inactive';
  subscription_id: number | null;
  plan_id: number | null;
  plan_name: string | null;
  monthly_fee: number | null;
  start_date: string | null;
  end_date: string | null;
  subscription_status: string | null;
  trainer_id: number | null;
  trainer_name: string;
  last_check_in: string | null;
  total_visits: number;
}

export interface PlanRow {
  plan_id: number;
  plan_name: string;
  duration_days: number;
  monthly_fee: number;
  max_pt_sessions: number;
  tier_level: string;
  description: string;
  is_active: number;
}

export interface TrainerRow {
  trainer_id: number;
  trainer_name: string;
  specialization: string;
  trainer_status: string;
  hourly_rate: number;
  active_clients: number;
  completed_sessions: number;
  scheduled_sessions: number;
}

export interface SubscriptionRow {
  subscription_id: number;
  member_id: number;
  member_name: string;
  plan_id: number;
  plan_name: string;
  monthly_fee: number;
  duration_days: number;
  assigned_trainer_id: number | null;
  trainer_name: string;
  start_date: string;
  end_date: string;
  status: string;
  auto_renew: number;
}

export interface PaymentRow {
  payment_id: number;
  subscription_id: number;
  member_name: string;
  plan_name: string;
  amount_paid: number;
  payment_date: string;
  payment_method: string;
  invoice_ref: string;
  payment_status: string;
  subscription_status: string;
  subscription_end_date: string;
}

export interface AttendanceRow {
  attendance_id: number;
  member_id: number;
  member_name: string;
  check_in_at: string;
  check_out_at: string | null;
  zone_accessed: string;
}

export interface SessionRow {
  session_id: number;
  trainer_id: number;
  trainer_name: string;
  member_id: number;
  member_name: string;
  session_date: string;
  start_time: string;
  end_time: string;
  focus_area: string;
  session_status: string;
}

export interface EquipmentRow {
  equipment_id: number;
  equipment_name: string;
  serial_number: string;
  zone: string;
  purchase_date: string;
  last_service_date: string;
  next_service_due: string;
  condition_status: 'Operational' | 'Maintenance Due' | 'Under Repair';
  service_cost: number;
}

export interface SchemaTable {
  name: string;
  sql: string;
  rowCount: number;
  columns: Array<{
    cid: number;
    name: string;
    type: string;
    notnull: number;
    dflt_value: string | null;
    pk: number;
  }>;
  foreignKeys: Array<{
    id: number;
    seq: number;
    table: string;
    from: string;
    to: string;
    on_update: string;
    on_delete: string;
    match: string;
  }>;
  indexes: Array<{
    seq: number;
    name: string;
    unique: number;
    origin: string;
    partial: number;
  }>;
}

export interface SchemaMetadata {
  tables: SchemaTable[];
  views: Array<{ name: string; sql: string }>;
  triggers: Array<{ name: string; tbl_name: string; sql: string }>;
  indexes: Array<{ name: string; tbl_name: string; sql: string }>;
  fullSchemaSql: string;
}

export interface SqlPreset {
  id: string;
  title: string;
  category: 'Joins' | 'Subqueries' | 'Aggregation & HAVING' | 'Views' | 'Indexes & Plans';
  concept: string;
  description: string;
  sql: string;
}

export interface SqlQueryResult {
  columns: string[];
  rows: Array<Record<string, unknown>>;
  rowCount: number;
  truncated: boolean;
  elapsedMs: number;
}

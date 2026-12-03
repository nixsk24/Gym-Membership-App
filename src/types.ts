export interface MembershipPlan {
  plan_id: number;
  plan_code: string;
  plan_name: string;
  monthly_price: number;
  duration_days: number;
  access_level: string;
  class_credits_per_month: number;
  guest_passes_per_month: number;
  description: string;
  is_featured: boolean;
}

export interface Trainer {
  trainer_id: number;
  full_name: string;
  email: string;
  specialty: string;
  certification: string;
  years_experience: number;
  bio: string;
  hourly_rate: number;
  is_active: boolean;
  scheduled_sessions?: number;
  total_bookings?: number;
  total_capacity?: number;
}

export interface WorkoutSession {
  session_id: number;
  trainer_id: number;
  trainer_name: string;
  trainer_specialty: string;
  title: string;
  category: string;
  studio_zone: string;
  session_date: string;
  start_time: string;
  duration_minutes: number;
  max_capacity: number;
  booked_count: number;
  spots_remaining: number;
  intensity_level: 'Foundation' | 'Intermediate' | 'High Output';
}

export interface MemberProfile {
  member_id: number;
  full_name: string;
  email: string;
  phone: string;
  emergency_contact: string;
  member_status: 'active' | 'frozen' | 'inactive';
  joined_at: string;
  subscription_id: number | null;
  plan_id: number | null;
  plan_code: string | null;
  plan_name: string | null;
  monthly_price: number | null;
  access_level: string | null;
  start_date: string | null;
  end_date: string | null;
  subscription_status: 'active' | 'expired' | 'cancelled' | null;
  auto_renew: boolean;
}

export interface PaymentRecord {
  payment_id: number;
  subscription_id: number;
  member_id: number;
  plan_name: string;
  amount: number;
  payment_method: 'card' | 'ach' | 'apple_pay' | 'desk';
  payment_status: 'paid' | 'refunded' | 'pending';
  receipt_code: string;
  paid_at: string;
}

export interface MemberBooking {
  booking_id: number;
  session_id: number;
  title: string;
  category: string;
  studio_zone: string;
  session_date: string;
  start_time: string;
  duration_minutes: number;
  trainer_name: string;
  booking_status: 'confirmed' | 'cancelled' | 'attended';
  booked_at: string;
}

export interface AttendanceRecord {
  attendance_id: number;
  member_id: number;
  member_name?: string;
  plan_name?: string;
  check_in_time: string;
  zone_entered: string;
  check_in_method: 'portal_pass' | 'front_desk' | 'nfc_band';
}

export interface MemberPortalData {
  member: MemberProfile;
  payments: PaymentRecord[];
  bookings: MemberBooking[];
  attendance: AttendanceRecord[];
}

export interface MonthlyRevenueByPlan {
  billing_month: string;
  plan_id: number;
  plan_name: string;
  payment_count: number;
  total_revenue: number;
}

export interface ExpiringSubscription {
  subscription_id: number;
  member_id: number;
  full_name: string;
  email: string;
  plan_name: string;
  monthly_price: number;
  end_date: string;
  days_remaining: number;
  auto_renew: boolean;
}

export interface AdminOverviewData {
  kpis: {
    active_members: number;
    total_members: number;
    monthly_revenue: number;
    expiring_soon_count: number;
    class_utilization_pct: number;
    today_checkins: number;
  };
  revenue_by_plan: MonthlyRevenueByPlan[];
  trainer_workload: Trainer[];
  expiring_subscriptions: ExpiringSubscription[];
  members: MemberProfile[];
}

export interface AdminAttendanceData {
  active_profiles: MemberProfile[];
  recent_logs: AttendanceRecord[];
}

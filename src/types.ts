export type SitePage = 'home' | 'classes' | 'auth' | 'staff-login' | 'portal' | 'admin';

export type UserRole = 'customer' | 'staff';

export interface AuthUser {
  account_id: number;
  email: string;
  role: UserRole;
  full_name: string;
  member_id: number | null;
  staff_title: string | null;
}

export interface MembershipPlan {
  plan_id: number;
  plan_name: string;
  duration_days: number;
  price: number;
  personal_training_sessions: number;
  description: string;
}

export interface TrainerProfile {
  trainer_id: number;
  full_name: string;
  specialty: string;
  email: string;
  hourly_rate: number;
  total_sessions: number;
  total_bookings: number;
}

export interface WorkoutSession {
  session_id: number;
  trainer_id: number;
  trainer_name: string;
  trainer_specialty: string;
  title: string;
  session_date: string;
  start_time: string;
  end_time: string;
  max_capacity: number;
  booked_count: number;
  spots_remaining: number;
}

export interface MemberPortalData {
  member: {
    member_id: number;
    full_name: string;
    email: string;
    phone: string;
    date_of_birth: string;
    join_date: string;
    emergency_contact: string;
  };
  subscription: {
    subscription_id: number;
    plan_id: number;
    plan_name: string;
    price: number;
    duration_days: number;
    personal_training_sessions: number;
    description: string;
    start_date: string;
    end_date: string;
    days_remaining: number;
    status: string;
  } | null;
  subscriptions: Array<{
    subscription_id: number;
    plan_id: number;
    plan_name: string;
    price: number;
    duration_days: number;
    personal_training_sessions: number;
    start_date: string;
    end_date: string;
    status: string;
  }>;
  payments: Array<{
    payment_id: number;
    amount: number;
    payment_method: string;
    payment_date: string;
    transaction_ref: string;
    plan_name: string;
  }>;
  bookings: Array<{
    booking_id: number;
    session_id: number;
    title: string;
    trainer_name: string;
    trainer_specialty: string;
    session_date: string;
    start_time: string;
    end_time: string;
    booked_at: string;
  }>;
  attendance: Array<{
    log_id: number;
    check_in_time: string;
    check_out_time: string | null;
  }>;
}

export interface AdminStaffRow {
  account_id: number;
  full_name: string;
  email: string;
  staff_title: string;
  is_active: boolean;
  created_at: string;
}

export interface AdminOverviewData {
  kpis: {
    total_members: number;
    active_members: number;
    monthly_revenue: number;
    most_popular_plan: string;
    most_popular_count: number;
    expiring_count: number;
    open_checkins: number;
    active_staff_count: number;
    active_trainers_count: number;
  };
  monthlyRevenue: Array<{
    billing_month: string;
    transactions: number;
    revenue: number;
  }>;
  revenueByPlan: Array<{
    plan_name: string;
    unit_price: number;
    active_members: number;
    cumulative_revenue: number;
  }>;
  trainerWorkload: Array<{
    trainer_id: number;
    trainer_name: string;
    specialty: string;
    hourly_rate: number;
    total_sessions: number;
    total_bookings: number;
    total_capacity_seats: number;
    utilization_pct: number;
  }>;
  activeStaff: AdminStaffRow[];
  expiringSoon: Array<{
    subscription_id: number;
    member_id: number;
    full_name: string;
    email: string;
    phone: string;
    plan_name: string;
    renewal_price: number;
    end_date: string;
    days_remaining: number;
  }>;
}

export interface AdminMemberRow {
  member_id: number;
  full_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  join_date: string;
  emergency_contact: string;
  has_login_account: boolean;
  subscription_id: number | null;
  plan_id: number | null;
  plan_name: string | null;
  plan_price: number | null;
  start_date: string | null;
  end_date: string | null;
  subscription_status: string;
  last_check_in: string | null;
}

export interface AdminAttendanceData {
  logs: Array<{
    log_id: number;
    member_id: number;
    full_name: string;
    email: string;
    plan_name: string;
    check_in_time: string;
    check_out_time: string | null;
  }>;
  sessionRosters: Array<{
    session_id: number;
    title: string;
    trainer_name: string;
    session_date: string;
    start_time: string;
    end_time: string;
    max_capacity: number;
    attendees: Array<{
      booking_id: number;
      member_id: number;
      full_name: string;
      booked_at: string;
    }>;
  }>;
}

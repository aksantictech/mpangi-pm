// Types partagés — reflètent le schéma SQL de supabase/migrations/*.sql
// (à remplacer plus tard par `supabase gen types typescript` si besoin).

export type AppRole = "admin" | "gestionnaire" | "direction" | "consultation";

export type ContractStatus =
  | "brouillon"
  | "en_cours"
  | "a_surveiller"
  | "en_retard"
  | "suspendu"
  | "cloture"
  | "annule";

export type ContractCurrency = "USD" | "CDF" | "AUTRE";

export type DelayBucket =
  | "normal"
  | "pre_alerte"
  | "alerte"
  | "critique"
  | "en_retard"
  | ContractStatus;

export interface Profile {
  id: string;
  full_name: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  role: AppRole;
  custom_role_label: string | null;
  extra_permissions: Record<string, boolean>;
  department_id: string | null;
  phone: string | null;
  avatar_url: string | null;
  active: boolean;
  archived: boolean;
  created_at: string;
}

export interface Department {
  id: string;
  name: string;
  active: boolean;
  created_at: string;
}

export interface Responsible {
  id: string;
  profile_id: string | null;
  full_name: string;
  function_title: string | null;
  department_id: string | null;
  phone: string | null;
  email: string | null;
  active: boolean;
  created_at: string;
}

export interface ContractType {
  id: string;
  name: string;
  active: boolean;
  created_at: string;
}

export interface Provider {
  id: string;
  name: string;
  responsible_name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  notes: string | null;
  logo_url: string | null;
  rating: number | null;
  active: boolean;
  created_at: string;
}

export interface Contract {
  id: string;
  code: string;
  title: string;
  description: string | null;
  category: string | null;
  category_id: string | null;
  department_id: string | null;
  primary_responsible_id: string;
  launch_date: string | null;
  submission_date: string | null;
  signature_date: string | null;
  due_date: string;
  duration_days: number | null;
  amount_total: number;
  currency: ContractCurrency;
  amount_paid: number;
  balance: number;
  status: ContractStatus;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface ContractWithDelay extends Contract {
  days_remaining: number;
  days_late: number;
  delay_bucket: DelayBucket;
  pre_alert_days: number;
  alert_days: number;
  critical_days: number;
  // jointures optionnelles ajoutées par les requêtes de l'app
  departments?: Pick<Department, "id" | "name"> | null;
  responsibles?: Pick<Responsible, "id" | "full_name" | "phone" | "email" | "profile_id"> | null;
  contract_types?: Pick<ContractType, "id" | "name"> | null;
}

export interface ContractMilestone {
  id: string;
  contract_id: string;
  label: string;
  target_date: string;
  completed_at: string | null;
  created_at: string;
}

export interface Bidder {
  id: string;
  contract_id: string;
  provider_id: string | null;
  company_name: string;
  contact_name: string | null;
  phone: string | null;
  email: string | null;
  offer_amount: number | null;
  is_winner: boolean;
  created_at: string;
}

export interface Payment {
  id: string;
  contract_id: string;
  amount: number;
  payment_date: string;
  note: string | null;
  created_by: string | null;
  created_at: string;
}

export interface AlertRow {
  id: string;
  contract_id: string;
  level: "pre_alerte" | "alerte" | "critique" | "echeance" | "retard";
  triggered_at: string;
  resolved: boolean;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  contract_id: string | null;
  message: string;
  read: boolean;
  created_at: string;
}

export interface ContractComment {
  id: string;
  contract_id: string;
  user_id: string | null;
  message: string;
  created_at: string;
}

export interface AuditLog {
  id: string;
  contract_id: string | null;
  user_id: string | null;
  action: string;
  details: Record<string, unknown> | null;
  created_at: string;
}

export interface DashboardStats {
  total_contracts: number;
  en_cours: number;
  echeance_30j: number;
  en_retard: number;
  clotures: number;
  amount_total: number;
  amount_paid: number;
  balance: number;
}

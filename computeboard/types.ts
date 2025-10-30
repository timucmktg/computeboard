
export enum CompanyStage {
  Lead = 'Lead',
  Pilot = 'Pilot',
  Active = 'Active',
  Churned = 'Churned',
}

export enum InsightSeverity {
  Critical = 'Critical',
  High = 'High',
  Medium = 'Medium',
  Low = 'Low',
}

export enum InsightStatus {
  Open = 'Open',
  InProgress = 'In Progress',
  Resolved = 'Resolved',
  WontFix = "Won't Fix",
}

export enum SavingsStatus {
  Proposed = 'Proposed',
  Accepted = 'Accepted',
  Implementing = 'Implementing',
  Realized = 'Realized',
  Rejected = 'Rejected',
}

export type Role = 'Admin' | 'Analyst' | 'Viewer';

export interface Company {
  id: string;
  name: string;
  cloud: string;
  region: string;
  monthlySpend: number;
  avgGpuUtil: number;
  totalRealizedSavings: number;
  potentialMonthlySavings: number;
  stage: CompanyStage;
  startDate: string;
  tags: string[];
  infraNotes: string;
}

export interface Job {
  id: string;
  companyId: string;
  companyName: string;
  jobType: string;
  gpuType: string;
  gpuCount: number;
  startTime: string;
  endTime: string;
  runHours: number;
  gpuUtil: number;
  idleGpuHours: number;
  cost: number;
  wasteFlag: boolean;
  notes?: string;
  gpuUtilTimeSeries?: { time: string; util: number }[];
}

export interface Insight {
  id: string;
  companyId: string;
  companyName: string;
  relatedRunId?: string;
  date: string;
  category: string;
  severity: InsightSeverity;
  summary: string;
  recommendedAction: string;
  estSavings: number;
  status: InsightStatus;
}

export interface SavingOpportunity {
  id: string;
  companyId: string;
  companyName: string;
  opportunity: string;
  source: string;
  baseline: number;
  current: number;
  estimatedMonthlySavings: number;
  realizedSavings: number;
  status: SavingsStatus;
  startDate?: string;
  endDate?: string;
}

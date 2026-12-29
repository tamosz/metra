export interface GroupSummary {
  scenario: string;
  mean: number;
  stdDev: number;
  min: number;
  max: number;
  spread: number;
  count: number;
}

export interface OutlierEntry {
  className: string;
  skillName: string;
  scenario: string;
  dps: number;
  deviations: number;
  direction: 'over' | 'under';
}

export interface BalanceAudit {
  groups: GroupSummary[];
  outliers: OutlierEntry[];
}

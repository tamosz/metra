import type {
  CharacterBuild,
  ComboSubResult,
  EvaluatedSkillResult,
  KnockbackInfo,
  SkillEvaluationOptions,
} from '@metra/engine';

export type { KnockbackInfo, ComboSubResult };

export interface ProposalChange {
  target: string;
  field: string;
  from?: number | string | boolean;
  to: number | string | boolean;
}

export interface Proposal {
  name: string;
  author: string;
  description?: string;
  changes: ProposalChange[];
}

export interface ScenarioConfig extends Omit<SkillEvaluationOptions, 'useUncappedForSelection'> {
  name: string;
  overrides?: Partial<Pick<CharacterBuild,
    'sharpEyes' | 'echoActive' | 'speedInfusion' |
    'mwLevel' | 'attackPotion' | 'shadowPartner' | 'bullseye'>>;
}

export interface ScenarioResult extends EvaluatedSkillResult {
  className: string;
  scenario: string;
}

export interface DeltaEntry {
  className: string;
  skillName: string;
  scenario: string;
  before: number;
  after: number;
  change: number;
  changePercent: number;
  uncappedBefore: number;
  uncappedAfter: number;
  uncappedChange: number;
  uncappedChangePercent: number;
  rankBefore?: number;
  rankAfter?: number;
}

export interface ComparisonResult {
  proposal: Proposal;
  before: ScenarioResult[];
  after: ScenarioResult[];
  deltas: DeltaEntry[];
}

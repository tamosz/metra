export * from '@metra/engine';
export {
  loadWeapons, loadAttackSpeed, loadMW, loadClassSkills, loadGearTemplate,
  discoverClasses, type ClassDiscoveryResult,
} from './data/loader.js';
export { computeBuild, type ClassBase } from './data/gear-compute.js';
export { applyProposal, skillSlug } from './proposals/apply.js';
export { compareProposal } from './proposals/compare.js';
export { runSimulation, type SimulationConfig, type GearTemplateMap } from './proposals/simulate.js';
export { validateProposal, ProposalValidationError } from './proposals/validate.js';
export type {
  Proposal, ProposalChange, ScenarioConfig, ScenarioResult, DeltaEntry, ComparisonResult,
} from './proposals/types.js';
export { renderComparisonReport, renderBaselineReport, type BaselineReportOptions } from './report/markdown.js';
export { renderAsciiChart } from './report/ascii-chart.js';
export { renderComparisonBBCode, renderBaselineBBCode } from './report/bbcode.js';
export { analyzeBalance } from './audit/analyze.js';
export { formatAuditReport } from './audit/format.js';
export type { BalanceAudit, OutlierEntry, GroupSummary } from './audit/types.js';

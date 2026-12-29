import type { ComparisonResult, ScenarioResult } from '../proposals/types.js';
import {
  buildBaselineRows,
  buildDeltaRows,
  groupDeltasByScenario,
  groupResultsByScenario,
} from './utils.js';

export function escapePipe(value: string): string {
  return value.replace(/\|/g, '\\|');
}

export interface BaselineReportOptions {
  showCapLoss?: boolean;
}

function pushMarkdownTable(lines: string[], headers: string[], aligns: string[], rows: string[][]): void {
  lines.push('| ' + headers.join(' | ') + ' |');
  lines.push('|' + aligns.join('|') + '|');
  for (const row of rows) lines.push('| ' + row.join(' | ') + ' |');
}

export function renderComparisonReport(result: ComparisonResult): string {
  const lines: string[] = [`# Proposal: ${result.proposal.name}`, ''];
  if (result.proposal.author) lines.push(`**Author:** ${result.proposal.author}`);
  if (result.proposal.description) lines.push(`**Description:** ${result.proposal.description}`);
  lines.push('', '## Changes', '');

  for (const change of result.proposal.changes) {
    const fromStr = change.from !== undefined ? ` (was ${change.from})` : '';
    lines.push(`- \`${change.target}.${change.field}\`: **${change.to}**${fromStr}`);
  }
  lines.push('');

  const scenarioGroups = groupDeltasByScenario(result.deltas);
  const sections =
    scenarioGroups.length > 1
      ? scenarioGroups
      : [{ scenario: 'DPS Comparison', deltas: scenarioGroups[0]?.deltas ?? result.deltas }];

  for (const group of sections) {
    const { hasRanks, rows } = buildDeltaRows(group.deltas, escapePipe);
    lines.push(`## ${group.scenario}`, '');
    pushMarkdownTable(
      lines,
      [...(hasRanks ? ['Rank'] : []), 'Class', 'Skill', 'Before', 'After', 'Change', '%'],
      [...(hasRanks ? ['------'] : []), '-------', '-------', '-------:', '------:', '-------:', '--:'],
      rows,
    );
    lines.push('');
  }

  return lines.join('\n');
}

export function renderBaselineReport(
  results: ScenarioResult[],
  options?: BaselineReportOptions,
): string {
  const showCapLoss = options?.showCapLoss ?? true;
  const lines: string[] = ['# DPS Rankings', ''];

  for (const group of groupResultsByScenario(results)) {
    lines.push(`## ${group.scenario}`, '');
    pushMarkdownTable(
      lines,
      ['Rank', 'Class', 'Skill', 'DPS', ...(showCapLoss ? ['Cap Loss'] : [])],
      ['-----:', '-------', '-------', '----:', ...(showCapLoss ? ['---------:'] : [])],
      buildBaselineRows(group.results, showCapLoss, escapePipe),
    );
    lines.push('');
  }

  return lines.join('\n');
}

import type { ComparisonResult, ScenarioResult } from '../proposals/types.js';
import {
  buildBaselineRows,
  buildDeltaRows,
  groupDeltasByScenario,
  groupResultsByScenario,
} from './utils.js';
import type { BaselineReportOptions } from './markdown.js';

export function escapeBBCode(value: string): string {
  return value.replace(/\[/g, '\uFF3B').replace(/\]/g, '\uFF3D');
}

interface ColumnDef {
  header: string;
  align: 'left' | 'right';
  minWidth: number;
}

function renderAlignedTable(lines: string[], columns: ColumnDef[], rows: string[][]): void {
  const widths = columns.map((col, i) =>
    Math.max(col.minWidth, col.header.length, ...rows.map((r) => r[i].length)),
  );
  const pad = (val: string, col: ColumnDef, w: number) =>
    col.align === 'right' ? val.padStart(w) : val.padEnd(w);

  const header = columns.map((col, i) => pad(col.header, col, widths[i])).join('  ');
  lines.push(header, '-'.repeat(header.length));
  for (const row of rows) {
    lines.push(columns.map((col, i) => pad(row[i], col, widths[i])).join('  '));
  }
}

export function renderComparisonBBCode(result: ComparisonResult): string {
  const lines: string[] = [`[b]Proposal: ${escapeBBCode(result.proposal.name)}[/b]`];
  if (result.proposal.author) lines.push(`[i]Author: ${escapeBBCode(result.proposal.author)}[/i]`);
  if (result.proposal.description) lines.push(`[i]${escapeBBCode(result.proposal.description)}[/i]`);
  lines.push('', '[b]Changes:[/b]');

  for (const change of result.proposal.changes) {
    const fromStr = change.from !== undefined ? ` (was ${change.from})` : '';
    lines.push(`  ${escapeBBCode(change.target)}.${change.field}: [b]${change.to}[/b]${fromStr}`);
  }
  lines.push('');

  for (const group of groupDeltasByScenario(result.deltas)) {
    const { hasRanks, rows } = buildDeltaRows(group.deltas);
    const columns: ColumnDef[] = [
      ...(hasRanks ? [{ header: 'Rank', align: 'left' as const, minWidth: 4 }] : []),
      { header: 'Class', align: 'left', minWidth: 5 },
      { header: 'Skill', align: 'left', minWidth: 5 },
      { header: 'Before', align: 'right', minWidth: 6 },
      { header: 'After', align: 'right', minWidth: 5 },
      { header: 'Change', align: 'right', minWidth: 6 },
      { header: '%', align: 'right', minWidth: 5 },
    ];
    lines.push(`[b]${escapeBBCode(group.scenario)}[/b]`, '[code]');
    renderAlignedTable(lines, columns, rows);
    lines.push('[/code]', '');
  }

  return lines.join('\n');
}

export function renderBaselineBBCode(
  results: ScenarioResult[],
  options?: BaselineReportOptions,
): string {
  const showCapLoss = options?.showCapLoss ?? true;
  const lines: string[] = ['[b]DPS Rankings[/b]', ''];
  const columns: ColumnDef[] = [
    { header: '#', align: 'right', minWidth: 1 },
    { header: 'Class', align: 'left', minWidth: 5 },
    { header: 'Skill', align: 'left', minWidth: 5 },
    { header: 'DPS', align: 'right', minWidth: 3 },
    ...(showCapLoss ? [{ header: 'Cap Loss', align: 'right' as const, minWidth: 8 }] : []),
  ];

  for (const group of groupResultsByScenario(results)) {
    lines.push(`[b]${escapeBBCode(group.scenario)}[/b]`, '[code]');
    renderAlignedTable(lines, columns, buildBaselineRows(group.results, showCapLoss));
    lines.push('[/code]', '');
  }

  return lines.join('\n');
}

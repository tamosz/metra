import type { BalanceAudit } from './types.js';
import { formatNumber } from '../report/utils.js';

const SIGMA = '\u03C3';
const INFINITY_SYM = '\u221E';

export function formatAuditReport(audit: BalanceAudit): string {
  const lines: string[] = ['# Balance Audit', '', '## Outliers', ''];
  if (audit.outliers.length === 0) {
    lines.push(`No outliers detected (threshold: 1.5${SIGMA}).`);
  } else {
    lines.push('| Class | Skill | Scenario | DPS | Deviation |');
    lines.push('|-------|-------|----------|----:|----------:|');
    for (const o of audit.outliers) {
      const dev = `${o.deviations > 0 ? '+' : ''}${o.deviations.toFixed(1)}${SIGMA}`;
      lines.push(`| ${o.className} | ${o.skillName} | ${o.scenario} | ${formatNumber(o.dps)} | ${dev} |`);
    }
  }
  lines.push('', '## Group Summaries', '', '| Scenario | Mean | Std Dev | Min | Max | Spread | Count |', '|----------|-----:|--------:|----:|----:|-------:|------:|');
  for (const g of audit.groups) {
    const spread = g.spread === Infinity ? INFINITY_SYM : g.spread.toFixed(2) + 'x';
    lines.push(`| ${g.scenario} | ${formatNumber(g.mean)} | ${formatNumber(g.stdDev)} | ${formatNumber(g.min)} | ${formatNumber(g.max)} | ${spread} | ${g.count} |`);
  }
  lines.push('');
  return lines.join('\n');
}

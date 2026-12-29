import type { ScenarioResult } from '@engine/proposals/types.js';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function formatRankingsCsv(rows: ScenarioResult[], capEnabled: boolean): string {
  const header = [
    'Rank',
    'Class',
    'Skill',
    'DPS',
    'Uncapped DPS',
    'Cap Loss %',
    'Attack Time (s)',
    'Crit Rate %',
  ];

  const sorted = [...rows].sort((a, b) =>
    capEnabled ? b.dps.dps - a.dps.dps : b.dps.uncappedDps - a.dps.uncappedDps,
  );

  const lines = [header.join(',')];
  for (let i = 0; i < sorted.length; i++) {
    const row = sorted[i];
    const line = [
      i + 1,
      row.className,
      row.skillName,
      Math.round(row.dps.dps),
      Math.round(row.dps.uncappedDps),
      row.dps.capLossPercent.toFixed(2),
      row.dps.attackTime.toFixed(2),
      (row.dps.totalCritRate * 100).toFixed(1),
    ].map(escapeCsvCell);
    lines.push(line.join(','));
  }

  return lines.join('\n');
}

export function downloadCsv(csv: string, filename: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

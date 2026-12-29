import { formatNumber } from './utils.js';

const FULL_BLOCK = '\u2588';

export interface ChartEntry {
  label: string;
  value: number;
}

export function renderAsciiChart(entries: ChartEntry[], maxWidth: number = 50): string {
  if (entries.length === 0) return '';
  const sorted = [...entries].sort((a, b) => b.value - a.value);
  const maxValue = sorted[0].value;
  const maxLabelLength = Math.max(...sorted.map((e) => e.label.length));
  return (
    sorted
      .map((entry) => {
        const barLength = maxValue > 0 ? Math.max(0, Math.round((entry.value / maxValue) * maxWidth)) : 0;
        return `  ${entry.label.padEnd(maxLabelLength)}  ${FULL_BLOCK.repeat(barLength)} ${formatNumber(entry.value)}`;
      })
      .join('\n') + '\n'
  );
}

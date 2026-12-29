import type { DeltaEntry, ScenarioResult } from '../proposals/types.js';

/** Format a number with thousands separators (locale-independent). */
export function formatNumber(n: number): string {
  const str = Math.round(n).toString();
  const negative = str.startsWith('-');
  const digits = negative ? str.slice(1) : str;
  const withCommas = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return negative ? '-' + withCommas : withCommas;
}

/** Format a change value with +/- prefix. */
export function formatChange(n: number): string {
  return (n > 0 ? '+' : '') + formatNumber(n);
}

/** Format a percentage with +/- prefix and one decimal. */
export function formatPercent(n: number): string {
  return (n > 0 ? '+' : '') + n.toFixed(1) + '%';
}

export function formatRank(before?: number, after?: number): string {
  if (before == null || after == null) return '-';
  return before === after ? String(before) : `${before}\u2192${after}`;
}

/** Format cap loss percentage. Returns '-' for negligible loss (<0.05%). */
export function formatCapLoss(percent: number): string {
  return percent < 0.05 ? '-' : percent.toFixed(1) + '%';
}

/** Sort deltas: changed entries first (by absolute % desc), then unchanged by className. */
export function sortDeltas(deltas: DeltaEntry[]): DeltaEntry[] {
  return [...deltas].sort((a, b) => {
    const aChanged = a.change !== 0 ? 0 : 1;
    const bChanged = b.change !== 0 ? 0 : 1;
    if (aChanged !== bChanged) return aChanged - bChanged;
    if (aChanged === 0) return Math.abs(b.changePercent) - Math.abs(a.changePercent);
    return a.className.localeCompare(b.className);
  });
}

function groupByScenario<T>(
  items: T[],
  getScenario: (item: T) => string,
): { scenario: string; items: T[] }[] {
  const groups: { scenario: string; items: T[] }[] = [];
  const indexMap = new Map<string, number>();
  for (const item of items) {
    const scenario = getScenario(item);
    let idx = indexMap.get(scenario);
    if (idx === undefined) {
      idx = groups.length;
      indexMap.set(scenario, idx);
      groups.push({ scenario, items: [] });
    }
    groups[idx].items.push(item);
  }
  return groups;
}

export function groupDeltasByScenario(
  deltas: DeltaEntry[],
): { scenario: string; deltas: DeltaEntry[] }[] {
  return groupByScenario(deltas, (d) => d.scenario ?? 'Buffed')
    .map((g) => ({ scenario: g.scenario, deltas: g.items }));
}

export function groupResultsByScenario(
  results: ScenarioResult[],
): { scenario: string; results: ScenarioResult[] }[] {
  return groupByScenario(results, (r) => r.scenario)
    .map((g) => ({ scenario: g.scenario, results: g.items }));
}

export function sortByDps(results: ScenarioResult[]): ScenarioResult[] {
  return [...results].sort((a, b) => b.dps.dps - a.dps.dps);
}

/** Build sorted, formatted delta table rows shared by Markdown and BBCode renderers. */
export function buildDeltaRows(
  deltas: DeltaEntry[],
  escape: (value: string) => string = (v) => v,
): { hasRanks: boolean; rows: string[][] } {
  const sorted = sortDeltas(deltas);
  const hasRanks = sorted.some((d) => d.rankBefore != null);
  const rows = sorted.map((d) => [
    ...(hasRanks ? [formatRank(d.rankBefore, d.rankAfter)] : []),
    escape(d.className),
    escape(d.skillName),
    formatNumber(d.before),
    formatNumber(d.after),
    formatChange(d.change),
    formatPercent(d.changePercent),
  ]);
  return { hasRanks, rows };
}

/** Build sorted, formatted baseline ranking rows shared by Markdown and BBCode renderers. */
export function buildBaselineRows(
  results: ScenarioResult[],
  showCapLoss: boolean,
  escape: (value: string) => string = (v) => v,
): string[][] {
  return sortByDps(results).map((r, i) => [
    String(i + 1),
    escape(r.className),
    escape(r.skillName),
    formatNumber(r.dps.dps),
    ...(showCapLoss ? [formatCapLoss(r.dps.capLossPercent)] : []),
  ]);
}

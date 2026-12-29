import { Fragment, useState, useMemo, useCallback, useRef, useLayoutEffect, useEffect } from 'react';
import { SkillDetailPanel } from '../SkillDetailPanel.js';
import { ClassIcon } from '../icons/index.js';
import { Tooltip } from '../Tooltip.js';
import { formatDps } from '../../utils/format.js';
import { getClassColor } from '../../utils/class-colors.js';
import { TH } from '../../utils/styles.js';
import type { ClassSkillData, DpsResult, SkillEntry } from '@metra/engine';
import type { ComparisonResult, ComboSubResult, KnockbackInfo, ProposalChange } from '@engine/proposals/types.js';
import { useProposalEdit } from '../../context/ProposalEditContext.js';
import { discoveredData } from '../../data/bundle.js';
import { skillSlug } from '@engine/proposals/apply.js';
import { buildDeltaMap, deltaMapKey } from '../../utils/delta-map.js';
import { TRANSITION_DURATION_MS, EMPHASIS_DURATION_MS, type AnimatedDpsResult } from '../../hooks/useAnimatedDps.js';
import { useAnimatedNumber } from '../../hooks/useAnimatedNumber.js';

type SortColumn = 'class' | 'skill' | 'dps' | 'capLoss';
type SortDirection = 'asc' | 'desc';

const COLUMN_DEFAULTS: Record<SortColumn, SortDirection> = {
  class: 'asc',
  skill: 'asc',
  dps: 'desc',
  capLoss: 'desc',
};

const CLASS_BY_NAME = new Map<string, [string, ClassSkillData]>(
  [...discoveredData.classDataMap.entries()].map(([key, data]) => [data.className, [key, data]]),
);

function buildSkillEditInfo(classKey: string, skill: SkillEntry, changes: ProposalChange[]) {
  const target = `${classKey}.${skillSlug(skill.name)}`;
  const skillFields: Record<string, number> = {};
  for (const field of ['basePower', 'multiplier', 'hitCount', 'maxTargets'] as const) {
    if (skill[field] !== undefined) skillFields[field] = skill[field];
  }
  const activeChanges: Record<string, number> = {};
  for (const change of changes) {
    if (change.target === target && typeof change.to === 'number') {
      activeChanges[change.field] = change.to;
    }
  }
  return { name: skill.name, skillFields, activeChanges, target };
}

function SortArrow({ direction }: { direction: SortDirection }) {
  return <span className="ml-1 text-[10px]">{direction === 'asc' ? '\u25B2' : '\u25BC'}</span>;
}

function AnimatedDpsCell({ value }: { value: number }) {
  return <>{formatDps(useAnimatedNumber(value, TRANSITION_DURATION_MS))}</>;
}

interface RankingRow {
  className: string;
  skillName: string;
  scenario: string;
  dps: DpsResult;
  description?: string;
  isComposite?: boolean;
  comboSubResults?: ComboSubResult[];
  kb?: KnockbackInfo;
}

export function RankingTable({
  data,
  capEnabled,
  editComparison,
  animation,
}: {
  data: RankingRow[];
  capEnabled: boolean;
  editComparison?: ComparisonResult | null;
  animation?: AnimatedDpsResult;
}) {
  const { editEnabled, editChanges, addEditChange, updateEditChange, removeEditChange } = useProposalEdit();

  const [sortColumn, setSortColumn] = useState<SortColumn>('dps');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const toggleRow = (key: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleSort = (column: SortColumn) => {
    if (column === sortColumn) setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortColumn(column);
      setSortDirection(COLUMN_DEFAULTS[column]);
    }
  };

  const getDps = useCallback((r: RankingRow) => (capEnabled ? r.dps.dps : r.dps.uncappedDps), [capEnabled]);
  const deltaMap = useMemo(() => buildDeltaMap(editComparison), [editComparison]);

  const editChangesRef = useRef(editChanges);
  editChangesRef.current = editChanges;

  const rowRefs = useRef<Map<string, HTMLTableRowElement>>(new Map());
  const prevPositions = useRef<Map<string, number>>(new Map());
  const lastEmphasisIdRef = useRef(-1);
  const [emphasisFading, setEmphasisFading] = useState(false);

  const getSkillEditInfo = useCallback((className: string, skillName: string) => {
    const entry = CLASS_BY_NAME.get(className);
    if (!entry) return null;
    const skill = entry[1].skills.find((s) => s.name === skillName);
    return skill ? buildSkillEditInfo(entry[0], skill, editChangesRef.current) : null;
  }, []);

  const getComboSkillEditInfo = useCallback((className: string, groupName: string) => {
    const entry = CLASS_BY_NAME.get(className);
    if (!entry) return null;
    const [classKey, classData] = entry;
    let subSkills = classData.skills.filter((s) => s.comboGroup === groupName);
    if (subSkills.length === 0) {
      const rotation = classData.mixedRotations?.find((r) => r.name === groupName);
      if (rotation) {
        const names = new Set(rotation.components.map((c) => c.skill));
        subSkills = classData.skills.filter((s) => names.has(s.name));
      }
    }
    return subSkills.length > 0 ? subSkills.map((s) => buildSkillEditInfo(classKey, s, editChangesRef.current)) : null;
  }, []);

  const applyFieldChange = useCallback((target: string, field: string, value: number, original: number) => {
    const index = editChangesRef.current.findIndex((c) => c.target === target && c.field === field);
    if (value === original) {
      if (index !== -1) removeEditChange(index);
    } else if (index !== -1) {
      updateEditChange(index, { target, field, from: original, to: value });
    } else {
      addEditChange({ target, field, from: original, to: value });
    }
  }, [addEditChange, updateEditChange, removeEditChange]);

  const handleFieldChange = useCallback((className: string, skillName: string, field: string, value: number, original: number) => {
    const entry = CLASS_BY_NAME.get(className);
    if (entry) applyFieldChange(`${entry[0]}.${skillSlug(skillName)}`, field, value, original);
  }, [applyFieldChange]);

  const getEffectiveDps = useCallback((r: RankingRow) => {
    const delta = deltaMap?.get(deltaMapKey(r.className, r.skillName, r.scenario));
    const change = delta ? (capEnabled ? delta.change : delta.uncappedChange) : 0;
    return delta && change !== 0 ? (capEnabled ? delta.after : delta.uncappedAfter) : getDps(r);
  }, [deltaMap, capEnabled, getDps]);

  const sorted = useMemo(() => {
    const dir = sortDirection === 'asc' ? 1 : -1;
    return [...data].sort((a, b) => {
      switch (sortColumn) {
        case 'class': return dir * a.className.localeCompare(b.className);
        case 'skill': return dir * a.skillName.localeCompare(b.skillName);
        case 'dps': return dir * (getEffectiveDps(a) - getEffectiveDps(b));
        case 'capLoss': return dir * (a.dps.capLossPercent - b.dps.capLossPercent);
      }
    });
  }, [data, sortColumn, sortDirection, getEffectiveDps]);

  const visibleRankDiffs = useMemo(() => {
    if (!deltaMap || sortColumn !== 'dps') return null;
    const baselineOrder = new Map(data.map((r, i) => [`${r.className}\0${r.skillName}`, i + 1]));
    const editOrder = [...data].sort((a, b) => getEffectiveDps(b) - getEffectiveDps(a));
    const diffs = new Map<string, number>();
    editOrder.forEach((r, i) => {
      const key = `${r.className}\0${r.skillName}`;
      const diff = (baselineOrder.get(key) ?? i + 1) - (i + 1);
      if (diff !== 0) diffs.set(key, diff);
    });
    return diffs;
  }, [data, deltaMap, sortColumn, getEffectiveDps]);

  const transitionId = animation?.transitionId;
  const prefersReducedMotion = animation?.prefersReducedMotion;

  useLayoutEffect(() => {
    if (transitionId !== undefined && !prefersReducedMotion && prevPositions.current.size > 0) {
      for (const [key, el] of rowRefs.current) {
        const oldTop = prevPositions.current.get(key);
        if (oldTop === undefined || expandedRows.has(key)) continue;
        const delta = oldTop - el.getBoundingClientRect().top;
        if (Math.abs(delta) < 1) continue;
        el.style.transform = `translateY(${delta}px)`;
        el.style.transition = 'none';
        requestAnimationFrame(() => {
          el.style.transition = `transform ${TRANSITION_DURATION_MS}ms ease-out`;
          el.style.transform = '';
        });
      }
    }
    const positions = new Map<string, number>();
    for (const [key, el] of rowRefs.current) positions.set(key, el.getBoundingClientRect().top);
    prevPositions.current = positions;
  }, [sorted, transitionId, prefersReducedMotion, expandedRows]);

  useEffect(() => {
    if (transitionId === undefined || transitionId === lastEmphasisIdRef.current) return;
    lastEmphasisIdRef.current = transitionId;
    setEmphasisFading(false);
    const timer = setTimeout(() => setEmphasisFading(true), EMPHASIS_DURATION_MS);
    return () => clearTimeout(timer);
  }, [transitionId]);

  const thSortable = `${TH} cursor-pointer select-none`;
  const columnCount = capEnabled ? 5 : 4;

  return (
    <>
      <div className="overflow-x-auto">
        <table data-testid="ranking-table" className="w-full border-collapse text-sm">
          <thead>
            <tr className="border-b border-border-default">
              <th className={TH}>#</th>
              <th className={`${thSortable} text-left`} onClick={() => handleSort('class')}>
                Class{sortColumn === 'class' && <SortArrow direction={sortDirection} />}
              </th>
              <th className={`${thSortable} text-left`} onClick={() => handleSort('skill')}>
                Skill{sortColumn === 'skill' && <SortArrow direction={sortDirection} />}
              </th>
              <th className={`${thSortable} text-right`} onClick={() => handleSort('dps')}>
                DPS{sortColumn === 'dps' && <SortArrow direction={sortDirection} />}
              </th>
              {capEnabled && (
                <th className={`${thSortable} text-right`} onClick={() => handleSort('capLoss')}>
                  Cap Loss{sortColumn === 'capLoss' && <SortArrow direction={sortDirection} />}
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {sorted.length === 0 ? (
              <tr>
                <td colSpan={columnCount} className="px-3 py-6 text-center text-sm text-text-dim">
                  No results for this filter combination
                </td>
              </tr>
            ) : (
              sorted.map((r, i) => {
                const rowKey = `${r.className}-${r.skillName}`;
                const isExpanded = expandedRows.has(rowKey);
                const delta = deltaMap?.get(deltaMapKey(r.className, r.skillName, r.scenario));
                const change = delta ? (capEnabled ? delta.change : delta.uncappedChange) : 0;
                const changePercent = delta ? (capEnabled ? delta.changePercent : delta.uncappedChangePercent) : 0;
                const displayDps = change !== 0 && delta ? (capEnabled ? delta.after : delta.uncappedAfter) : getDps(r);
                const rankDiff = visibleRankDiffs?.get(`${r.className}\0${r.skillName}`) ?? 0;
                const isHighImpact = (animation?.entries.get(`${r.className}|${r.skillName}`)?.isHighImpact ?? false) && !emphasisFading;
                const editInfo = isExpanded && editEnabled ? getSkillEditInfo(r.className, r.skillName) : null;
                const comboSkills = isExpanded && editEnabled && r.isComposite ? getComboSkillEditInfo(r.className, r.skillName) : null;

                return (
                  <Fragment key={rowKey}>
                    <tr
                      ref={(el) => {
                        if (el) rowRefs.current.set(rowKey, el);
                        else rowRefs.current.delete(rowKey);
                      }}
                      style={{
                        position: 'relative',
                        backgroundColor: isHighImpact ? `${getClassColor(r.className)}26` : undefined,
                        transition: 'background-color 1s ease-out',
                      }}
                      className={`border-b border-border-subtle hover:bg-white/[0.03] cursor-pointer ${change ? 'border-l-2 border-l-accent' : ''}`}
                      onClick={() => toggleRow(rowKey)}
                    >
                      <td className="px-3 py-2 w-8 text-text-faint">
                        <span className="inline-flex items-center gap-1">
                          <span className="text-[10px] text-text-faint">{isExpanded ? '\u25BE' : '\u25B8'}</span>
                          {i + 1}
                          {rankDiff !== 0 && (
                            <span className={`text-[9px] font-medium ${rankDiff > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                              {rankDiff > 0 ? `\u2191${rankDiff}` : `\u2193${-rankDiff}`}
                            </span>
                          )}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        <span className="inline-flex items-center gap-1.5">
                          <ClassIcon className={r.className} />
                          {r.className}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-text-secondary">
                        {r.skillName}
                        {r.description && <Tooltip text={r.description} />}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        <div className="flex items-center justify-end gap-2">
                          {animation && !animation.prefersReducedMotion ? <AnimatedDpsCell value={displayDps} /> : formatDps(displayDps)}
                          {change !== 0 && (
                            <span className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium leading-none ${
                              change > 0 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'
                            }`}>
                              {change > 0 ? '+' : ''}{changePercent.toFixed(1)}%
                            </span>
                          )}
                        </div>
                      </td>
                      {capEnabled && (
                        <td className="px-3 py-2 text-right tabular-nums text-text-muted">
                          {r.dps.capLossPercent < 0.05 ? '-' : `${r.dps.capLossPercent.toFixed(1)}%`}
                        </td>
                      )}
                    </tr>
                    {isExpanded && (
                      <tr>
                        <td colSpan={columnCount} className="p-0">
                          <SkillDetailPanel
                            dps={r.dps}
                            classColor={getClassColor(r.className)}
                            isComposite={!!r.isComposite}
                            comboSubResults={r.comboSubResults}
                            capEnabled={capEnabled}
                            kb={r.kb}
                            editEnabled={editEnabled}
                            skillFields={editInfo?.skillFields}
                            onFieldChange={(field, value, original) => handleFieldChange(r.className, r.skillName, field, value, original)}
                            activeChanges={editInfo?.activeChanges}
                            comboSkills={comboSkills ?? undefined}
                            onComboFieldChange={applyFieldChange}
                          />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      {sorted.length > 0 && (
        <div className="mt-2 text-right text-xs text-text-faint">
          Showing {sorted.length} {sorted.length === 1 ? 'entry' : 'entries'}
        </div>
      )}
    </>
  );
}

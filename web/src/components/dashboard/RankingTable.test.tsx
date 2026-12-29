import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ProposalEditProvider } from '../../context/ProposalEditContext.js';
import { RankingTable } from './RankingTable.js';

function makeRow(
  className: string,
  skillName: string,
  dps: number,
  capLossPercent: number,
) {
  return {
    className,
    skillName,
    scenario: 'Buffed',
    dps: {
      skillName,
      attackTime: 0.6,
      damageRange: { min: 10000, max: 20000, average: 15000 },
      skillDamagePercent: 500,
      critDamagePercent: 700,
      adjustedRangeNormal: 14000,
      adjustedRangeCrit: 13000,
      averageDamage: dps * 0.6,
      dps,
      uncappedDps: dps / (1 - capLossPercent / 100),
      capLossPercent,
      totalCritRate: 0.15,
      hitCount: 2,
      hasShadowPartner: false,
    },
  };
}

function renderTable(capEnabled = true) {
  const rows = [
    makeRow('Hero', 'Brandish (Sword)', 240000, 1.0),
    makeRow('Night Lord', 'Triple Throw', 300000, 5.0),
    makeRow('Bowmaster', 'Hurricane', 210000, 0.5),
  ];
  return render(
    <ProposalEditProvider>
      <RankingTable data={rows} capEnabled={capEnabled} />
    </ProposalEditProvider>,
  );
}

describe('RankingTable', () => {
  afterEach(cleanup);

  it('sorts by class, skill, dps, and capLoss when headers are clicked', () => {
    renderTable(true);
    const table = screen.getByTestId('ranking-table');
    const firstRowText = () => table.querySelectorAll('tbody tr')[0].textContent ?? '';

    expect(firstRowText()).toContain('Night Lord');

    fireEvent.click(screen.getByRole('columnheader', { name: /class/i }));
    expect(firstRowText()).toContain('Bowmaster');

    fireEvent.click(screen.getByRole('columnheader', { name: /skill/i }));
    expect(firstRowText()).toContain('Brandish (Sword)');

    fireEvent.click(screen.getByRole('columnheader', { name: /cap loss/i }));
    expect(firstRowText()).toContain('Night Lord');
  });

  it('hides Cap Loss column when capEnabled is false', () => {
    renderTable(false);
    expect(screen.queryByRole('columnheader', { name: /cap loss/i })).toBeNull();
    expect(screen.getByTestId('ranking-table').querySelectorAll('thead th')).toHaveLength(4);
  });

  it('expands skill detail panel when clicking a row', () => {
    renderTable(true);
    const rows = screen.getByTestId('ranking-table').querySelectorAll('tbody tr');
    fireEvent.click(rows[0]);
    expect(screen.getByTestId('ranking-table').querySelectorAll('tbody tr').length).toBeGreaterThan(3);
  });
});

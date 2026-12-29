import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import type { ReactNode } from 'react';

vi.mock('recharts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('recharts')>();
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: ReactNode }) => (
      <div style={{ width: 800, height: 400 }}>{children}</div>
    ),
  };
});

import { Dashboard } from './Dashboard.js';
import type { SimulationData } from '../hooks/useSimulation.js';
import { SimulationFiltersProvider } from '../context/SimulationFiltersContext.js';
import { ProposalEditProvider } from '../context/ProposalEditContext.js';

const mockDps = (dps: number) => ({
  skillName: 'Test',
  attackTime: 0.6,
  damageRange: { min: 10000, max: 20000, average: 15000 },
  skillDamagePercent: 500,
  critDamagePercent: 700,
  totalCritRate: 0.15,
  hitCount: 2,
  hasShadowPartner: false,
  adjustedRangeNormal: 14000,
  adjustedRangeCrit: 13000,
  averageDamage: dps * 0.6,
  dps,
  uncappedDps: dps * 1.02,
  capLossPercent: 2.0,
});

const mockSimulation: SimulationData = {
  results: [
    { scenario: 'Baseline', className: 'Hero', skillName: 'Brandish (Sword)', dps: mockDps(240000), headline: true },
    { scenario: 'Baseline', className: 'Night Lord', skillName: 'Triple Throw', dps: mockDps(300000), headline: true },
  ],
  classNames: ['Hero', 'Night Lord'],
  error: null,
};

globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

function renderDashboard() {
  return render(
    <SimulationFiltersProvider>
      <ProposalEditProvider>
        <Dashboard simulation={mockSimulation} />
      </ProposalEditProvider>
    </SimulationFiltersProvider>
  );
}

describe('Dashboard', () => {
  afterEach(cleanup);

  it('renders ranking table', () => {
    renderDashboard();
    expect(screen.getByTestId('ranking-table')).toBeTruthy();
  });

  it('shows class names in the table', () => {
    renderDashboard();
    const table = screen.getByTestId('ranking-table');
    expect(table.textContent).toContain('Night Lord');
    expect(table.textContent).toContain('Hero');
  });

  it('sorts by DPS descending by default (highest first)', () => {
    renderDashboard();
    const rows = screen.getByTestId('ranking-table').querySelectorAll('tbody tr');
    const firstRowText = rows[0].textContent || '';
    const secondRowText = rows[1].textContent || '';
    expect(firstRowText).toContain('Night Lord');
    expect(secondRowText).toContain('Hero');
  });
});

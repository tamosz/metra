import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { SimulationFiltersProvider } from '../context/SimulationFiltersContext.js';
import { PartyBuilder } from './PartyBuilder.js';

globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

vi.mock('./PartyTierList.js', () => ({
  PartyTierList: () => <div data-testid="party-tier-list-stub" />,
}));

function renderPartyBuilder() {
  return render(
    <SimulationFiltersProvider>
      <PartyBuilder />
    </SimulationFiltersProvider>,
  );
}

describe('PartyBuilder', () => {
  afterEach(() => {
    cleanup();
    window.history.replaceState(null, '', '/');
  });

  it('renders heading, class roster, and starts with no Total Party DPS', () => {
    renderPartyBuilder();
    expect(screen.getByRole('heading', { name: 'Party Builder' })).toBeTruthy();
    expect(screen.getByText('Class Roster')).toBeTruthy();
    expect(screen.queryByText('Total Party DPS')).toBeNull();
  });

  it('adds and removes a member from the roster', () => {
    renderPartyBuilder();
    fireEvent.click(screen.getByRole('button', { name: 'Hero' }));
    expect(screen.getByText('Total Party DPS')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Remove/i }));
    expect(screen.queryByText('Total Party DPS')).toBeNull();
  });

  it('loads a preset and displays active party buffs', () => {
    renderPartyBuilder();
    fireEvent.click(screen.getByRole('button', { name: 'Rainbow' }));
    expect(screen.getByText('Total Party DPS')).toBeTruthy();
    expect(screen.getByText('SE')).toBeTruthy();
  });

  it('updates party DPS when scenario controls change (targets, element)', () => {
    renderPartyBuilder();
    fireEvent.click(screen.getByRole('button', { name: 'Hero' }));
    const dpsText = () =>
      screen.getByText('Total Party DPS').nextElementSibling?.textContent ?? '';
    const singleTargetDps = dpsText();

    const targetInput = screen.getByRole('spinbutton');
    fireEvent.change(targetInput, { target: { value: '3' } });
    expect(dpsText()).not.toBe(singleTargetDps);
  });
});

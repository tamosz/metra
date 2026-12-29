import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { PartyBuilder } from './PartyBuilder.js';

globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

vi.mock('./PartyTierList.js', () => ({
  PartyTierList: () => <div data-testid="party-tier-list-stub" />,
}));

describe('PartyBuilder', () => {
  afterEach(() => {
    cleanup();
    window.history.replaceState(null, '', '/');
  });

  it('renders heading, class roster, and starts with no Total Party DPS', () => {
    render(<PartyBuilder />);
    expect(screen.getByRole('heading', { name: 'Party Builder' })).toBeTruthy();
    expect(screen.getByText('Class Roster')).toBeTruthy();
    expect(screen.queryByText('Total Party DPS')).toBeNull();
  });

  it('adds and removes a member from the roster', () => {
    render(<PartyBuilder />);
    fireEvent.click(screen.getByRole('button', { name: 'Hero' }));
    expect(screen.getByText('Total Party DPS')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Remove/i }));
    expect(screen.queryByText('Total Party DPS')).toBeNull();
  });

  it('loads a preset and displays active party buffs', () => {
    render(<PartyBuilder />);
    fireEvent.click(screen.getByRole('button', { name: 'Rainbow' }));
    expect(screen.getByText('Total Party DPS')).toBeTruthy();
    expect(screen.getByText('SE')).toBeTruthy();
  });
});

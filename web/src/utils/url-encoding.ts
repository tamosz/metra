import LZString from 'lz-string';
import type { Proposal } from '@engine/proposals/types.js';
import { validateProposal } from '@engine/proposals/validate.js';

export function encodeProposal(proposal: Proposal): string {
  return LZString.compressToEncodedURIComponent(JSON.stringify(proposal));
}

export function decodeProposal(encoded: string): Proposal | null {
  try {
    const json = LZString.decompressFromEncodedURIComponent(encoded);
    return json ? validateProposal(JSON.parse(json)) : null;
  } catch {
    return null;
  }
}

export function getProposalFromUrl(): Proposal | null {
  const hash = window.location.hash;
  return hash.startsWith('#p=') ? decodeProposal(hash.slice(3)) : null;
}

export function setProposalInUrl(proposal: Proposal): void {
  window.history.replaceState(null, '', `#p=${encodeProposal(proposal)}`);
}

export function clearProposalFromUrl(): void {
  window.history.replaceState(null, '', window.location.pathname);
}

const EMPTY_PARTY_SENTINEL = '_';

export function encodeParty(members: string[]): string {
  return members.length === 0 ? EMPTY_PARTY_SENTINEL : members.join(',');
}

export function decodeParty(encoded: string): string[] | null {
  try {
    if (!encoded) return null;
    if (encoded === EMPTY_PARTY_SENTINEL) return [];
    return encoded.split(',').filter((s) => /^[a-z][a-z0-9-]*$/.test(s)).slice(0, 6);
  } catch {
    return null;
  }
}

export function getPartyFromUrl(): string[] | null {
  const hash = window.location.hash;
  return hash.startsWith('#party=') ? decodeParty(hash.slice(7)) : null;
}

export function setPartyInUrl(members: string[]): void {
  window.history.replaceState(null, '', `#party=${encodeParty(members)}`);
}

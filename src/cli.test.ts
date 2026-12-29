import { describe, it, expect, afterEach, vi } from 'vitest';
import { writeFileSync, mkdtempSync } from 'fs';
import { join } from 'path';
import { tmpdir } from 'os';
import { loadProposal, parseCliArgs, USAGE, main } from './cli.js';

describe('loadProposal', () => {
  function withTempFile(filename: string, content: string): string {
    const dir = mkdtempSync(join(tmpdir(), 'cli-test-'));
    const filepath = join(dir, filename);
    writeFileSync(filepath, content, 'utf-8');
    return filepath;
  }

  it('loads and validates a well-formed proposal', () => {
    const path = withTempFile('valid.json', JSON.stringify({
      name: 'Test Proposal',
      author: 'Tester',
      changes: [{ target: 'hero.brandish-sword', field: 'basePower', to: 280 }],
    }));
    const proposal = loadProposal(path);
    expect(proposal.name).toBe('Test Proposal');
    expect(proposal.author).toBe('Tester');
    expect(proposal.changes).toHaveLength(1);
    expect(proposal.changes[0].to).toBe(280);
  });

  it('throws with path info for missing file', () => {
    expect(() => loadProposal('/nonexistent/proposal.json')).toThrow(
      /Failed to parse \/nonexistent\/proposal\.json/
    );
  });

  it('throws with parse error for invalid JSON', () => {
    const path = withTempFile('bad.json', '{ not valid json }');
    expect(() => loadProposal(path)).toThrow(/Failed to parse/);
  });

  it('throws validation error for valid JSON with invalid structure', () => {
    const path = withTempFile('no-name.json', JSON.stringify({
      author: 'Tester',
      changes: [],
    }));
    expect(() => loadProposal(path)).toThrow(/non-empty "name"/);
  });

  it('throws validation error for empty changes array', () => {
    const path = withTempFile('empty-changes.json', JSON.stringify({
      name: 'Empty',
      author: 'Tester',
      changes: [],
    }));
    expect(() => loadProposal(path)).toThrow(/at least one change/);
  });
});

describe('parseCliArgs', () => {
  it('returns defaults when no flags are provided', () => {
    expect(parseCliArgs([])).toEqual({
      help: false,
      audit: false,
      uncapped: false,
      bullseyeOff: false,
      targetCount: undefined,
      kbConfig: undefined,
      proposalPath: undefined,
    });
  });

  it('parses all supported flags and positional proposal path', () => {
    const parsed = parseCliArgs([
      '--audit',
      '--uncapped',
      '--no-bullseye',
      '--targets', '6',
      '--kb',
      '--kb-interval', '2.0',
      '--kb-accuracy', '270',
      'proposals/test.json',
    ]);
    expect(parsed).toEqual({
      help: false,
      audit: true,
      uncapped: true,
      bullseyeOff: true,
      targetCount: 6,
      kbConfig: { bossAttackInterval: 2.0, bossAccuracy: 270 },
      proposalPath: 'proposals/test.json',
    });
  });

  it('uses default KB interval and accuracy when --kb is passed alone', () => {
    const parsed = parseCliArgs(['--kb']);
    expect(parsed.kbConfig).toEqual({ bossAttackInterval: 1.5, bossAccuracy: 250 });
  });

  it('supports --help and -h', () => {
    expect(parseCliArgs(['--help']).help).toBe(true);
    expect(parseCliArgs(['-h']).help).toBe(true);
  });

  it('throws on unknown flags', () => {
    expect(() => parseCliArgs(['--taargets', '6'])).toThrow(/Unknown option/);
  });

  it('floors fractional --targets values', () => {
    expect(parseCliArgs(['--targets', '6.7']).targetCount).toBe(6);
  });

  it('throws on missing or invalid --targets values', () => {
    expect(() => parseCliArgs(['--targets'])).toThrow();
    expect(() => parseCliArgs(['--targets', 'abc'])).toThrow(/positive integer/);
    expect(() => parseCliArgs(['--targets', '0'])).toThrow(/positive integer/);
    expect(() => parseCliArgs(['--targets', '-1'])).toThrow(/ambiguous/);
    expect(() => parseCliArgs(['--targets=-1'])).toThrow(/positive integer/);
  });

  it('throws on invalid --kb-interval and --kb-accuracy values', () => {
    expect(() => parseCliArgs(['--kb', '--kb-interval', '0'])).toThrow(/positive number/);
    expect(() => parseCliArgs(['--kb', '--kb-interval', '-2'])).toThrow(/ambiguous/);
    expect(() => parseCliArgs(['--kb', '--kb-interval=-2'])).toThrow(/positive number/);
    expect(() => parseCliArgs(['--kb', '--kb-accuracy', '0'])).toThrow(/positive integer/);
    expect(() => parseCliArgs(['--kb', '--kb-accuracy', 'abc'])).toThrow(/positive integer/);
  });
});

describe('main', () => {
  const origArgv = process.argv;
  afterEach(() => {
    process.argv = origArgv;
    vi.restoreAllMocks();
  });

  it('prints usage and exits early when --help is provided', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    process.argv = ['node', 'cli.ts', '--help'];
    main();
    expect(logSpy).toHaveBeenCalledWith(USAGE);
  });

  it('throws when given a nonexistent proposal path', () => {
    process.argv = ['node', 'cli.ts', '/nonexistent/proposal.json'];
    expect(() => main()).toThrow(/Failed to parse/);
  });

  it('throws when --targets has an invalid value', () => {
    process.argv = ['node', 'cli.ts', '--targets', 'abc'];
    expect(() => main()).toThrow(/positive integer/);
  });
});

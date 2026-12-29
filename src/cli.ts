import { readFileSync } from 'fs';
import { resolve } from 'path';
import { fileURLToPath } from 'url';
import { parseArgs } from 'node:util';
import {
  loadWeapons,
  loadAttackSpeed,
  loadMW,
  discoverClasses,
} from './data/loader.js';
import { compareProposal } from './proposals/compare.js';
import { runSimulation } from './proposals/simulate.js';
import type { SimulationConfig } from './proposals/simulate.js';
import type { ScenarioConfig } from './proposals/types.js';
import { validateProposal } from './proposals/validate.js';
import { renderComparisonReport, renderBaselineReport } from './report/markdown.js';
import { renderAsciiChart } from './report/ascii-chart.js';
import { analyzeBalance } from './audit/analyze.js';
import { formatAuditReport } from './audit/format.js';

export const USAGE = `Usage: npm run simulate -- [options] [proposal.json]

Options:
  --audit                Append statistical balance audit report
  --uncapped             Show uncapped DPS (ignore 199,999 damage cap)
  --no-bullseye          Disable Corsair Bullseye multiplier
  --targets <N>          Simulate multi-target training with N mobs
  --kb                   Enable experimental knockback uptime modeling
  --kb-interval <sec>    Boss attack interval in seconds (default: 1.5)
  --kb-accuracy <num>    Boss accuracy (default: 250)
  -h, --help             Show this help message`;

export interface CliOptions {
  help: boolean;
  audit: boolean;
  uncapped: boolean;
  bullseyeOff: boolean;
  targetCount: number | undefined;
  kbConfig: { bossAttackInterval: number; bossAccuracy: number } | undefined;
  proposalPath: string | undefined;
}

export function loadProposal(path: string) {
  const fullPath = resolve(path);
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(fullPath, 'utf-8'));
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new Error(`Failed to parse ${path}: ${msg}`, { cause: e });
  }
  return validateProposal(raw);
}

export function parseCliArgs(argv: string[] = process.argv.slice(2)): CliOptions {
  const { values, positionals } = parseArgs({
    args: argv,
    options: {
      audit: { type: 'boolean', default: false },
      uncapped: { type: 'boolean', default: false },
      'no-bullseye': { type: 'boolean', default: false },
      targets: { type: 'string' },
      kb: { type: 'boolean', default: false },
      'kb-interval': { type: 'string' },
      'kb-accuracy': { type: 'string' },
      help: { type: 'boolean', short: 'h', default: false },
    },
    allowPositionals: true,
    strict: true,
  });

  let targetCount: number | undefined;
  if (values.targets !== undefined) {
    const val = Number(values.targets);
    if (!Number.isFinite(val) || val < 1) {
      throw new Error('--targets requires a positive integer (e.g., --targets 6)');
    }
    targetCount = Math.floor(val);
  }

  let kbConfig: { bossAttackInterval: number; bossAccuracy: number } | undefined;
  if (values.kb) {
    const interval = values['kb-interval'] !== undefined ? Number(values['kb-interval']) : 1.5;
    const accuracy = values['kb-accuracy'] !== undefined ? Number(values['kb-accuracy']) : 250;
    if (!Number.isFinite(interval) || interval <= 0) {
      throw new Error('--kb-interval requires a positive number (e.g., --kb-interval 1.5)');
    }
    if (!Number.isFinite(accuracy) || accuracy < 1) {
      throw new Error('--kb-accuracy requires a positive integer (e.g., --kb-accuracy 250)');
    }
    kbConfig = { bossAttackInterval: interval, bossAccuracy: accuracy };
  }

  return {
    help: values.help ?? false,
    audit: values.audit ?? false,
    uncapped: values.uncapped ?? false,
    bullseyeOff: values['no-bullseye'] ?? false,
    targetCount,
    kbConfig,
    proposalPath: positionals[0],
  };
}

export function main() {
  const {
    help,
    audit: auditFlag,
    uncapped,
    bullseyeOff,
    targetCount,
    kbConfig,
    proposalPath,
  } = parseCliArgs();

  if (help) {
    console.log(USAGE);
    return;
  }

  // Load game data
  const gameData = {
    weaponData: loadWeapons(),
    attackSpeedData: loadAttackSpeed(),
    mwData: loadMW(),
  };
  const { classNames, classDataMap, builds } = discoverClasses();

  const baseline: ScenarioConfig = {
    name: uncapped ? 'Baseline (Uncapped)' : (kbConfig ? 'Baseline (KB, experimental)' : 'Baseline'),
  };
  if (kbConfig) {
    baseline.bossAttackInterval = kbConfig.bossAttackInterval;
    baseline.bossAccuracy = kbConfig.bossAccuracy;
  }
  if (bullseyeOff) {
    baseline.overrides = { ...baseline.overrides, bullseye: false };
  }
  const scenarios: ScenarioConfig[] = [baseline];
  if (targetCount != null && targetCount > 1) {
    const training: ScenarioConfig = {
      name: `Training (${targetCount} mobs)`,
      targetCount,
    };
    if (bullseyeOff) {
      training.overrides = { bullseye: false };
    }
    scenarios.push(training);
  }

  const config: SimulationConfig = {
    classes: classNames,
    scenarios,
  };

  if (!proposalPath) {
    // Baseline mode: show DPS rankings for all classes
    const results = runSimulation(
      config,
      classDataMap,
      builds,
      gameData,
    );

    const displayResults = uncapped
      ? results.map((r) => ({
          ...r,
          dps: { ...r.dps, dps: r.dps.uncappedDps },
        }))
      : results;

    const report = renderBaselineReport(displayResults, { showCapLoss: !uncapped });
    console.log(report);

    // ASCII chart for the first scenario
    const firstScenario = displayResults[0]?.scenario;
    const firstScenarioResults = displayResults.filter((r) => r.scenario === firstScenario);
    if (firstScenarioResults.length > 0) {
      console.log(renderAsciiChart(
        firstScenarioResults.map((r) => ({
          label: `${r.className} ${r.skillName}`,
          value: r.dps.dps,
        }))
      ));
    }

    if (auditFlag) {
      const audit = analyzeBalance(displayResults);
      console.log(formatAuditReport(audit));
    }
    return;
  }

  // Proposal mode: compare before/after
  const proposal = loadProposal(proposalPath);

  const result = compareProposal(
    proposal,
    config,
    classDataMap,
    builds,
    gameData,
  );

  const report = renderComparisonReport(result);
  console.log(report);
}

const isMain = process.argv[1] != null && fileURLToPath(import.meta.url) === resolve(process.argv[1]);
if (isMain) {
  try {
    main();
  } catch (err: unknown) {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
  }
}

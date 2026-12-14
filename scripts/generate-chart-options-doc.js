#!/usr/bin/env node
/**
 * Writes the generated part of doc/cards/chart/options-by-type.md (which chart
 * options work on which chart type) from src/charts/chart-type-options.js and
 * the chart docs' key tables. Run after changing an option or its docs:
 * `npm run docs:chart-options` (`--check` exits 1 when the page is stale).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { withChartOptionsDoc } from './lib/chart-options-doc.js';

const file = new URL('../doc/cards/chart/options-by-type.md', import.meta.url);
const page = readFileSync(file, 'utf8');
const next = withChartOptionsDoc(page);

if (process.argv.includes('--check')) {
  if (next !== page) {
    console.error('doc/cards/chart/options-by-type.md is stale: run npm run docs:chart-options');
    process.exit(1);
  }
  console.log('options-by-type.md is up to date');
} else if (next !== page) {
  writeFileSync(file, next);
  console.log('wrote doc/cards/chart/options-by-type.md');
} else {
  console.log('options-by-type.md is up to date');
}

#!/usr/bin/env node
/**
 * generate-third-party-licenses.js - write THIRD_PARTY_LICENSES (committed) from the
 * register of non-npm material, scripts/data/third-party-material.json.
 *
 *   node scripts/generate-third-party-licenses.js           write it
 *   node scripts/generate-third-party-licenses.js --check   exit 1 when it is stale
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, thirdPartyLicensesText } from './lib/third-party-material.js';

const out = join(ROOT, 'THIRD_PARTY_LICENSES');
const text = thirdPartyLicensesText();
if (process.argv.includes('--check')) {
  if (!existsSync(out) || readFileSync(out, 'utf8') !== text) {
    console.error('❌ THIRD_PARTY_LICENSES is stale: run npm run build:licenses');
    process.exit(1);
  }
  console.log('✅ THIRD_PARTY_LICENSES matches the register');
} else {
  writeFileSync(out, text);
  console.log('✅ Wrote THIRD_PARTY_LICENSES');
}

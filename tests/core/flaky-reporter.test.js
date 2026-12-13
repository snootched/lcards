/**
 * The CI flaky reporter (tests/browser/flaky-reporter.mjs, 2026-12-13): a test that
 * passed on a retry is written to the job summary and annotated; a first-try pass
 * or a failure is not.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import FlakyReporter from '../browser/flaky-reporter.mjs';

const fakeTest = (id, title, line) => ({ id, titlePath: () => ['', 'chart-types.spec.js', title], location: { file: join(process.cwd(), 'tests/browser/chart-types.spec.js'), line } });

test('flaky tests (passed on a retry) go to the job summary and a warning; others do not', () => {
    const dir = mkdtempSync(join(tmpdir(), 'flaky-'));
    const summary = join(dir, 'summary.md');
    const before = process.env.GITHUB_STEP_SUMMARY;
    process.env.GITHUB_STEP_SUMMARY = summary;
    const logs = [];
    const log = console.log;
    console.log = (line) => logs.push(line);
    try {
        const r = new FlakyReporter();
        r.onTestEnd(fakeTest('a', 'tracer: runs on a new value', 250), { status: 'passed', retry: 1 });
        r.onTestEnd(fakeTest('b', 'chart-chord: draws', 91), { status: 'passed', retry: 0 });
        r.onTestEnd(fakeTest('c', 'split: the chip', 184), { status: 'failed', retry: 2 });
        r.onEnd();
    } finally {
        console.log = log;
        if (before === undefined) delete process.env.GITHUB_STEP_SUMMARY; else process.env.GITHUB_STEP_SUMMARY = before;
    }
    const text = readFileSync(summary, 'utf8');
    assert.match(text, /Flaky tests/);
    assert.match(text, /tests\/browser\/chart-types\.spec\.js:250` .*tracer: runs on a new value \(retry 1\)/);
    assert.doesNotMatch(text, /chart-chord|split: the chip/);
    assert.deepEqual(logs, ['::warning file=tests/browser/chart-types.spec.js,line=250::Flaky: passed on retry 1: chart-types.spec.js › tracer: runs on a new value']);
});

test('no flaky tests: nothing written', () => {
    const dir = mkdtempSync(join(tmpdir(), 'flaky-'));
    const summary = join(dir, 'summary.md');
    process.env.GITHUB_STEP_SUMMARY = summary;
    try {
        const r = new FlakyReporter();
        r.onTestEnd(fakeTest('a', 'x', 1), { status: 'passed', retry: 0 });
        r.onEnd();
    } finally {
        delete process.env.GITHUB_STEP_SUMMARY;
    }
    assert.equal(existsSync(summary), false);
});

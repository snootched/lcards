/**
 * A Playwright reporter for CI: lists the tests that failed and then passed on a
 * retry (flaky) in the job summary ($GITHUB_STEP_SUMMARY) and as warning
 * annotations, so a test that starts flaking shows before it fails a run. Used
 * beside the line reporter when CI is set (playwright.config.js,
 * playwright.docs.config.js).
 */
import { appendFileSync } from 'node:fs';

export default class FlakyReporter {
    constructor() {
        /** @type {Map<string, {title: string, file: string, retries: number}>} */
        this.flaky = new Map();
    }

    /** @param {any} test @param {any} result */
    onTestEnd(test, result) {
        if (result.status === 'passed' && result.retry > 0) {
            this.flaky.set(test.id, { title: test.titlePath().slice(1).join(' › '), file: `${test.location.file.replace(process.cwd() + '/', '')}:${test.location.line}`, retries: result.retry });
        }
    }

    onEnd() {
        if (!this.flaky.size) return;
        const list = [...this.flaky.values()];
        for (const t of list) console.log(`::warning file=${t.file.split(':')[0]},line=${t.file.split(':')[1]}::Flaky: passed on retry ${t.retries}: ${t.title}`);
        const summary = process.env.GITHUB_STEP_SUMMARY;
        if (summary) {
            appendFileSync(summary, `\n### Flaky tests (passed on a retry)\n\n${list.map((t) => `- \`${t.file}\` ${t.title} (retry ${t.retries})`).join('\n')}\n`);
        }
    }
}

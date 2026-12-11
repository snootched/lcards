/**
 * The MSD's root <svg> has no viewBox: its view box is a data attribute and the fit to
 * the card is one CSS transform (#435: WebKit ignores the viewBox for the cards inside
 * a control's foreignObject). The maths of that transform, and a guard against code
 * that reads or writes a viewBox on the rendered root again.
 */
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { installJsdom } from '../helpers/jsdom-env.js';

const env = installJsdom();
after(() => env.restore());

const { setMsdRootSvgViewBox, readRenderedViewBox, fitMsdRootSvg, MSD_VIEW_BOX_ATTR } =
    await import('../../src/utils/lcards-anchor-helpers.js');

const rootSvg = (viewBox) => {
    const svg = env.dom.window.document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 10 10');
    svg.setAttribute('preserveAspectRatio', 'none');
    setMsdRootSvgViewBox(svg, viewBox);
    return svg;
};
/** Where the transform puts a view box point, in host px. */
const place = (svg, x, y) => {
    // CSSOM may shorten translate(400px, 0px) to translate(400px)
    const m = /translate\(([-\d.e]+)px(?:, ([-\d.e]+)px)?\) scale\(([-\d.e]+)\)/.exec(svg.style.transform);
    assert.ok(m, `transform: ${svg.style.transform}`);
    const [tx, ty, k] = [m[1], m[2] ?? 0, m[3]].map(Number);
    return [tx + x * k, ty + y * k];
};
const near = (got, want) => got.forEach((v, i) => assert.ok(Math.abs(v - want[i]) < 1e-6, `${got} vs ${want}`));

test('the root svg carries its view box as a data attribute, sized in view box px, with no viewBox', () => {
    const svg = rootSvg([-85, 100, 1160, 440]);
    assert.equal(svg.hasAttribute('viewBox'), false);
    assert.equal(svg.hasAttribute('preserveAspectRatio'), false);
    assert.equal(svg.getAttribute(MSD_VIEW_BOX_ATTR), '-85 100 1160 440');
    assert.equal(svg.getAttribute('width'), '1160');
    assert.equal(svg.getAttribute('height'), '440');
    assert.match(svg.getAttribute('style'), /overflow: visible/);
    assert.match(svg.getAttribute('style'), /transform-origin: 0 0/);
    assert.deepEqual(readRenderedViewBox(svg), { x: -85, y: 100, width: 1160, height: 440 });
});

test('readRenderedViewBox reads a plain viewBox too, and rejects a bad one', () => {
    const doc = env.dom.window.document;
    const plain = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    plain.setAttribute('viewBox', '0,0 200 100');
    assert.deepEqual(readRenderedViewBox(plain), { x: 0, y: 0, width: 200, height: 100 });
    plain.setAttribute('viewBox', '0 0 0 100');
    assert.equal(readRenderedViewBox(plain), null);
    assert.equal(readRenderedViewBox(doc.createElementNS('http://www.w3.org/2000/svg', 'svg')), null);
    assert.equal(readRenderedViewBox(null), null);
});

test('a host with the view box aspect: the view box corners land on the host corners', () => {
    const svg = rootSvg([-85, 100, 800, 300]);
    assert.equal(fitMsdRootSvg(svg, 1200, 450), true);
    near(place(svg, -85, 100), [0, 0]);
    near(place(svg, 715, 400), [1200, 450]);
});

test('a wider or taller host: the whole view box shows, centred (xMidYMid meet)', () => {
    const wide = rootSvg([0, 0, 800, 300]);
    fitMsdRootSvg(wide, 1600, 300);
    near(place(wide, 0, 0), [400, 0]);
    near(place(wide, 800, 300), [1200, 300]);
    const tall = rootSvg([10, 20, 800, 300]);
    fitMsdRootSvg(tall, 400, 600);
    near(place(tall, 10, 20), [0, 225]);
    near(place(tall, 810, 320), [400, 375]);
});

test('no size yet: no transform is set, and the old one stays', () => {
    const svg = rootSvg([0, 0, 800, 300]);
    assert.equal(fitMsdRootSvg(svg, 0, 0), false);
    assert.equal(svg.style.transform, '');
    fitMsdRootSvg(svg, 800, 300);
    const before = svg.style.transform;
    assert.equal(fitMsdRootSvg(svg, 0, 300), false);
    assert.equal(svg.style.transform, before);
});

test('MSD code never reads or writes a viewBox on the rendered root svg', () => {
    const files = [];
    const walk = (dir) => {
        for (const name of readdirSync(dir)) {
            const p = join(dir, name);
            if (statSync(p).isDirectory()) walk(p);
            else if (p.endsWith('.js')) files.push(p);
        }
    };
    walk('src/msd');
    walk('src/editor/dialogs/msd-studio');
    files.push('src/cards/lcards-msd.js', 'src/editor/dialogs/lcards-msd-studio-dialog.js', 'src/editor/components/lcards-msd-live-preview.js');
    const bad = [];
    for (const file of files) {
        readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
            if (/^\s*(\/\/|\*)/.test(line)) return;
            if (/\.viewBox\.baseVal|[gs]etAttribute\(\s*['"`]viewBox['"`]/.test(line)) bad.push(`${file}:${i + 1}: ${line.trim()}`);
        });
    }
    assert.deepEqual(bad, [], 'use readRenderedViewBox(svg) / setMsdRootSvgViewBox(svg, viewBox) (lcards-anchor-helpers.js)');
});

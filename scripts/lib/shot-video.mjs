/**
 * Shared by scripts/release-shots.mjs and scripts/dashboard-shots.mjs: scripted
 * steps on a Home Assistant page, and real-time screencast recording to WebM.
 *
 * Steps (in order): { click: selector } | { hover: selector } | { wait: ms }
 *   | { eval: 'js' } | { service: [domain, service, data] }
 *   | { type: [selector, text] } | { drag: [selector, from, to, ms] }
 *   | { tap: [selector, count, gap ms] }  (real mouse taps at its centre)
 *   | { finger: true }  a touch ring that follows the pointer while it is pressed (drags)
 *   | { dragTo: [from selector, to selector, ms] }  a real mouse drag between two elements' centres
 *   | { dragY: [selector, from, to, ms] }  like drag, up and down (fractions of its height)
 *   | { goto: '/path' }  (dashboard-shots only cares that the page settles again)
 *   | { press: 'Control+Space' }  a key or chord on the focused element
 *   | { state: [entity_id, state, attributes?] }  a fake state in HA's state machine
 *       (HAClient.setState: never reaches a device); restoreStates() puts the real
 *       ones back afterwards
 *   | { mark: 'label' }  records the time (ms since `marks.start`) in `marks.list`,
 *       e.g. for captions
 *   | { navigate: '/path', settle: ms }  Home Assistant's own in-app navigation (no page
 *       reload: views change as when a user taps a tab, so a layout entrance plays)
 *   | { hold: [selector, ms, fx?, fy?] }  a real long press at its centre (or at fractions
 *       fx, fy of its box: the up arrow of a d-pad), with a ring while held
 *   | { caption: [text, ms, subtitle?] }  an LCARS title card over the page for ms
 *       (drawn in the page, so it is in the recording; the take continues under it)
 */
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';

export async function runSteps(page, client, steps = [], marks = null) {
    for (const step of steps) {
        if (step.mark !== undefined) marks?.list.push({ label: step.mark, t: Date.now() - marks.start });
        else if (step.state) {
            const [entityId, state, attributes] = step.state;
            client._realStates ??= new Map();
            if (!client._realStates.has(entityId)) client._realStates.set(entityId, await client.getState(entityId));
            await client.setState(entityId, state, attributes);
            client._fakeStates ??= new Map();
            client._fakeStates.set(entityId, String(state));
        }
        else if (step.press) await page.keyboard.press(step.press);
        else if (step.click) await page.locator(step.click).first().dispatchEvent('click');
        else if (step.hover) await page.locator(step.hover).first().hover();
        else if (step.wait) await page.waitForTimeout(step.wait);
        else if (step.eval) await page.evaluate(step.eval);
        else if (step.service) await client.callService(...step.service);
        else if (step.type) await page.locator(step.type[0]).first().pressSequentially(step.type[1], { delay: 40 });
        else if (step.drag) {
            const [selector, from, to, ms = 1000] = step.drag;
            const box = await page.locator(selector).first().boundingBox();
            const y = box.y + box.height / 2;
            const frames = Math.max(2, Math.round(ms / 40));
            await page.mouse.move(box.x + box.width * from, y);
            await page.mouse.down();
            for (let i = 1; i <= frames; i++) {
                await page.mouse.move(box.x + box.width * (from + (to - from) * (i / frames)), y);
                await page.waitForTimeout(40);
            }
            await page.waitForTimeout(600);
            await page.mouse.up();
        }
        else if (step.finger) {
            // Headless recordings draw no cursor: a ring where the finger is, while it presses
            await page.evaluate(() => {
                if (document.getElementById('lcards-shot-finger')) return;
                const ring = document.createElement('div');
                ring.id = 'lcards-shot-finger';
                ring.style.cssText = 'position:fixed;left:0;top:0;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;display:none;'
                    + 'border:3px solid rgba(255,255,255,0.9);background:rgba(255,255,255,0.3);pointer-events:none;z-index:2147483647';
                document.body.appendChild(ring);
                // a modal dialog sits in the top layer, above any z-index: the ring joins it as a popover
                if (ring.showPopover) {
                    ring.popover = 'manual';
                    ring.style.cssText += ';inset:auto;left:0;top:0;padding:0;overflow:visible;box-sizing:border-box';
                    ring.showPopover();
                }
                const at = (e) => { ring.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`; };
                window.addEventListener('pointerdown', (e) => { at(e); ring.style.display = 'block'; }, true);
                window.addEventListener('pointermove', at, true);
                for (const type of ['pointerup', 'pointercancel', 'dragend', 'drop']) window.addEventListener(type, () => { ring.style.display = 'none'; }, true);
                // a native drag and drop cancels the pointer and sends drag events instead
                window.addEventListener('dragover', (e) => { at(e); ring.style.display = 'block'; }, true);
            });
        }
        else if (step.dragTo || step.dragY) {
            let x0, y0, x1, y1, ms;
            if (step.dragTo) {
                // the target may only show once a drag is under way (drop rows of a board)
                const [from, to, t = 1000] = step.dragTo;
                const a = await page.locator(from).first().boundingBox();
                await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
                await page.mouse.down();
                await page.mouse.move(a.x + a.width / 2 + 12, a.y + a.height / 2 + 12, { steps: 4 });
                await page.waitForTimeout(450);
                const b = await page.locator(to).first().boundingBox();
                const [x0, y0, x1, y1] = [a.x + a.width / 2 + 12, a.y + a.height / 2 + 12, b.x + b.width / 2, b.y + Math.min(b.height - 4, 16)];
                const frames = Math.max(2, Math.round(t / 40));
                for (let i = 1; i <= frames; i++) {
                    await page.mouse.move(x0 + (x1 - x0) * (i / frames), y0 + (y1 - y0) * (i / frames));
                    await page.waitForTimeout(40);
                }
                // the layout may have moved while dragging: end on the target as it is now
                const end = await page.locator(to).first().boundingBox();
                if (end) await page.mouse.move(end.x + end.width / 2, end.y + Math.min(end.height - 4, 16), { steps: 3 });
                await page.waitForTimeout(400);
                await page.mouse.up();
                continue;
            } else {
                const [selector, from, to, t = 1000] = step.dragY;
                const box = await page.locator(selector).first().boundingBox();
                const x = box.x + box.width / 2;
                [x0, y0, x1, y1, ms] = [x, box.y + box.height * from, x, box.y + box.height * to, t];
            }
            const frames = Math.max(2, Math.round(ms / 40));
            await page.mouse.move(x0, y0);
            await page.mouse.down();
            for (let i = 1; i <= frames; i++) {
                await page.mouse.move(x0 + (x1 - x0) * (i / frames), y0 + (y1 - y0) * (i / frames));
                await page.waitForTimeout(40);
            }
            await page.waitForTimeout(500);
            await page.mouse.up();
        }
        else if (step.tap) {
            // Real mouse taps at an element's centre: [selector, count = 1, gap ms = 150]
            // A touch ring shows each tap (headless recordings draw no cursor).
            const [selector, count = 1, gap = 150] = step.tap;
            await page.locator(selector).first().scrollIntoViewIfNeeded().catch(() => {});
            const box = await page.locator(selector).first().boundingBox();
            if (!box) throw new Error(`tap: ${selector} is not on the page`);
            const x = box.x + box.width / 2;
            const y = box.y + box.height / 2;
            for (let i = 0; i < count; i++) {
                await page.evaluate(([x, y]) => {
                    const ring = document.createElement('div');
                    ring.style.cssText = `position:fixed;left:${x - 22}px;top:${y - 22}px;width:44px;height:44px;border-radius:50%;`
                        + 'border:3px solid rgba(255,255,255,0.9);background:rgba(255,255,255,0.25);pointer-events:none;z-index:2147483647';
                    document.body.appendChild(ring);
                    ring.animate([{ transform: 'scale(0.6)', opacity: 1 }, { transform: 'scale(1.4)', opacity: 0 }], { duration: 450, easing: 'ease-out' })
                        .finished.then(() => ring.remove());
                }, [x, y]);
                await page.mouse.click(x, y, { delay: 60 });
                if (i < count - 1) await page.waitForTimeout(gap);
            }
        }
        else if (step.goto) { await page.goto(step.goto); await page.waitForTimeout(step.settle ?? 3000); }
        else if (step.navigate) {
            await page.evaluate((path) => {
                history.pushState(null, '', path);
                window.dispatchEvent(new CustomEvent('location-changed', { detail: { replace: false } }));
            }, step.navigate);
            await page.waitForTimeout(step.settle ?? 2500);
        }
        else if (step.hold) {
            const [selector, ms = 1200, fx = 0.5, fy = 0.5] = step.hold;
            await page.locator(selector).first().scrollIntoViewIfNeeded().catch(() => {});
            const box = await page.locator(selector).first().boundingBox();
            if (!box) throw new Error(`hold: ${selector} is not on the page`);
            const x = box.x + box.width * fx;
            const y = box.y + box.height * fy;
            await page.evaluate(([x, y, ms]) => {
                const ring = document.createElement('div');
                ring.style.cssText = `position:fixed;left:${x - 24}px;top:${y - 24}px;width:48px;height:48px;border-radius:50%;`
                    + 'border:3px solid rgba(255,255,255,0.9);background:rgba(255,255,255,0.25);pointer-events:none;z-index:2147483647';
                document.body.appendChild(ring);
                ring.animate([{ transform: 'scale(0.7)' }, { transform: 'scale(1)' }], { duration: Math.min(ms, 400), fill: 'forwards' });
                setTimeout(() => ring.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250 }).finished.then(() => ring.remove()), ms);
            }, [x, y, ms]);
            await page.mouse.move(x, y);
            await page.mouse.down();
            await page.waitForTimeout(ms);
            await page.mouse.up();
        }
        else if (step.caption) {
            const [text, ms = 2500, subtitle = ''] = step.caption;
            await page.evaluate(([text, ms, subtitle]) => {
                const card = document.createElement('div');
                card.style.cssText = 'position:fixed;left:48px;bottom:48px;z-index:2147483646;pointer-events:none;display:flex;'
                    + 'align-items:stretch;gap:10px;font-family:Antonio,"LCARS",sans-serif;text-transform:uppercase;color:#000;';
                const cap = document.createElement('div');
                cap.style.cssText = 'width:44px;border-radius:24px 0 0 24px;background:var(--lcars-orange, #f90);';
                const body = document.createElement('div');
                body.style.cssText = 'background:var(--lcars-orange, #f90);padding:10px 28px 10px 16px;border-radius:0 24px 24px 0;'
                    + 'display:flex;flex-direction:column;justify-content:center;';
                const title = document.createElement('div');
                title.textContent = text;
                title.style.cssText = 'font-size:40px;line-height:1;letter-spacing:2px;';
                body.appendChild(title);
                if (subtitle) {
                    const sub = document.createElement('div');
                    sub.textContent = subtitle;
                    sub.style.cssText = 'font-size:20px;line-height:1.2;letter-spacing:1px;margin-top:4px;';
                    body.appendChild(sub);
                }
                card.append(cap, body);
                document.body.appendChild(card);
                card.animate([{ opacity: 0, transform: 'translateX(-24px)' }, { opacity: 1, transform: 'none' }], { duration: 300, fill: 'forwards' });
                setTimeout(() => card.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }).finished.then(() => card.remove()), ms);
            }, [text, ms, subtitle]);
        }
        else throw new Error(`unknown step ${JSON.stringify(step)}`);
    }
}


/**
 * Square off the top-left of a view crop. The HA-LCARS theme draws an elbow curve
 * under HA's toolbar (hui-root's .toolbar::before, a grey box-shadow) that hangs into
 * the top of the view, so a picture cropped to the view shows a grey corner. Only for
 * view crops: full-viewport pictures keep the theme's toolbar as it is.
 */
export async function hideToolbarElbow(page) {
    await page.evaluate(() => {
        const find = (r) => {
            for (const n of r.querySelectorAll('*')) {
                if (n.tagName === 'HUI-ROOT') return n;
                const inner = n.shadowRoot && find(n.shadowRoot);
                if (inner) return inner;
            }
            return null;
        };
        const root = find(document)?.shadowRoot;
        if (!root || root.querySelector('#lcards-shot-no-elbow')) return;
        const style = document.createElement('style');
        style.id = 'lcards-shot-no-elbow';
        style.textContent = '.toolbar::before { display: none !important; }';
        root.appendChild(style);
    });
}

/**
 * Put back the real states that `state` steps replaced, unless a real update has
 * already replaced the fake one.
 */
export async function restoreStates(client) {
    for (const [entityId, real] of client._realStates ?? []) {
        const now = await client.getState(entityId);
        if (real && now?.state === client._fakeStates?.get(entityId)) await client.setState(entityId, real.state, real.attributes);
    }
    client._realStates?.clear();
    client._fakeStates?.clear();
}

/**
 * Record the page in real time with the DevTools screencast while `during` runs.
 * Frames arrive only when the page changes; each keeps its timestamp.
 */
export async function recordScreencast(page, clip, during, { maxWidth, maxHeight, quality = 92 } = {}) {
    const cdp = await page.context().newCDPSession(page);
    const frames = [];
    let recording = true;
    cdp.on('Page.screencastFrame', (f) => {
        if (recording) frames.push({ data: f.data, t: f.metadata.timestamp });  // frames still in flight after the stop are dropped
        cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
    });
    // JPEG, not PNG: a 1080p PNG per frame is slow enough to drop frames under load.
    // maxWidth / maxHeight: frames scaled down in the browser (cheaper to grab, so fewer are dropped)
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality, everyNthFrame: 1, ...(maxWidth && { maxWidth }), ...(maxHeight && { maxHeight }) });
    const start = Date.now() / 1000;
    await during();
    recording = false;
    await cdp.send('Page.stopScreencast');
    // A last frame at the end so the final state holds for its time.
    if (frames.length) frames.push({ data: frames.at(-1).data, t: Date.now() / 1000 });
    if (frames.length && frames[0].t > start) frames.unshift({ data: frames[0].data, t: start });
    return frames;
}

/** Colour tags for every video we write (standard range BT.709). */
export const VIDEO_COLOUR = ['-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'];

/**
 * Frames (with timestamps) -> cropped video at their real timing: VP9 WebM, or H.264
 * MP4 when `out` ends in .mp4. `maxWidth` caps the output width (default 1600).
 * Asynchronous on purpose: a busy clip (the Borg effect) takes minutes to encode, and a
 * blocked event loop cannot answer Home Assistant's websocket pings, so the connection
 * was dropped and every later service call waited forever.
 */
export async function encodeFrames(frames, out, clip, { maxWidth = 1600 } = {}) {
    if (frames.length < 2) throw new Error('no screencast frames');
    const dir = join(tmpdir(), `lcards-frames-${process.pid}-${Date.now()}`);
    mkdirSync(dir, { recursive: true });
    const list = [];
    frames.forEach((f, i) => {
        const file = join(dir, `${String(i).padStart(5, '0')}.jpg`);
        writeFileSync(file, Buffer.from(f.data, 'base64'));
        list.push(`file '${file}'`);
        if (i < frames.length - 1) list.push(`duration ${Math.max(0.001, frames[i + 1].t - f.t).toFixed(3)}`);
    });
    writeFileSync(join(dir, 'list.txt'), list.join('\n') + '\n');
    const crop = `crop=${clip.width - (clip.width % 2)}:${clip.height - (clip.height % 2)}:${clip.x}:${clip.y}`;
    await promisify(execFile)('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', join(dir, 'list.txt'),
        // Standard (TV) range BT.709: JPEG frames are full range, which Chrome's
        // hardware decoders show as a black, stalled video.
        '-vf', `${crop},fps=30,scale='trunc(min(${maxWidth},iw)/2)*2':-2:out_range=tv:out_color_matrix=bt709,format=yuv420p`,
        ...VIDEO_COLOUR,
        ...(out.endsWith('.mp4')
            ? ['-c:v', 'libx264', '-crf', '18', '-preset', 'slow', '-movflags', '+faststart']
            // row-mt + cpu-used 4: several times faster than libvpx's slowest default
            : ['-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '34', '-row-mt', '1', '-cpu-used', '4']),
        '-pix_fmt', 'yuv420p', '-an', out], { maxBuffer: 16 * 1024 * 1024 });
    rmSync(dir, { recursive: true, force: true });
}

/** A WebM's GIF twin (for GitHub, which plays GIFs but not WebM in markdown). */
export function webmToGif(webm, gif) {
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', webm, '-vf',
        "fps=15,scale='min(800,iw)':-2:flags=lanczos,split[a][b];[a]palettegen=stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4",
        gif]);
}

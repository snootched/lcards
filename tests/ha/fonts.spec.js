/**
 * The font manager's backend against the dev Home Assistant (reports/fonts/font-manager-plan.md,
 * step 2): lcards/fonts/get|scan|save|delete, the upload view and the user fonts
 * stylesheet, as an admin and as a non-admin. Python changes need a Home Assistant
 * restart before this sees them.
 *
 * Uses files named lcards-test-*.ttf in /config/www/lcards/fonts/ and the key
 * lcards_user_lcards_test; the fonts record is put back as it was afterwards.
 */
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { HAClient, HA_URL, readToken, withNonAdminUser } from './ha-client.mjs';

const TOKEN = readToken();
const ANTONIO = readFileSync(fileURLToPath(new URL('../../src/assets/fonts/antonio-variablefont_wght.ttf', import.meta.url)));
const FILE = 'lcards-test-antonio.ttf';
const KEY = 'lcards_user_lcards_test';

/** @type {HAClient} */
let client;
/** @type {Record<string, any>} */
let before;

/**
 * @param {string} token
 * @param {string} name
 * @param {Buffer | string} bytes
 * @param {string} [query]
 */
async function upload(token, name, bytes, query = '') {
    const form = new FormData();
    form.append('file', new Blob([bytes]), name);
    const res = await fetch(`${HA_URL}/api/lcards/fonts/upload${query}`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form });
    return { status: res.status, body: await res.json().catch(() => null) };
}

const css = async (headers = {}) => {
    const res = await fetch(`${HA_URL}/api/lcards/fonts.css`, { headers });
    return { status: res.status, headers: res.headers, text: res.status === 200 ? await res.text() : '' };
};

/** @param {Promise<any>} p */
const errorCode = (p) => p.then(() => 'ok', (e) => String(e?.message ?? e).split(':')[0]);

test.beforeAll(async () => {
    client = await HAClient.connect(TOKEN);
    before = (await client.call({ type: 'lcards/fonts/get' })).record.fonts;
});

test.afterAll(async () => {
    await client.call({ type: 'lcards/fonts/save', fonts: before }).catch(() => {});
    for (const f of [FILE, 'lcards-test-fake.ttf']) await client.call({ type: 'lcards/fonts/delete', file: f, force: true }).catch(() => {});
    client?.close();
});

test('fonts: the backend probe advertises the font manager', async () => {
    const info = await client.call({ type: 'lcards/info' });
    expect(info.capabilities).toContain('fonts');
});

test('fonts: an admin uploads a font; bad files are refused with a reason', async () => {
    await client.call({ type: 'lcards/fonts/delete', file: FILE, force: true }).catch(() => {});
    const added = await upload(TOKEN, FILE, ANTONIO);
    expect(added.status).toBe(200);
    expect(added.body).toMatchObject({ file: FILE, valid: true, family: 'Antonio', kind: 'truetype', native: true });

    expect((await upload(TOKEN, FILE, ANTONIO)).body?.code).toBe('exists');
    expect((await upload(TOKEN, FILE, ANTONIO, '?overwrite=1')).status).toBe(200);
    expect((await upload(TOKEN, 'notes.txt', 'hello')).body?.code).toBe('invalid_file');
    expect((await upload(TOKEN, 'lcards-test-fake.ttf', 'hello, not a font')).body?.code).toBe('not_a_font');
    expect((await upload(TOKEN, 'lcards-test-set.ttf', Buffer.concat([Buffer.from('ttcf'), Buffer.alloc(64)]))).body?.code).toBe('collection');
    const big = await upload(TOKEN, 'lcards-test-big.woff2', Buffer.concat([Buffer.from('wOF2'), Buffer.alloc(10 * 1024 * 1024)]));
    expect(big.status).toBe(413);

    const scan = await client.call({ type: 'lcards/fonts/scan' });
    const file = scan.files.find((f) => f.file === FILE);
    expect(file).toMatchObject({ family: 'Antonio', weight: 400, style: 'normal', used_by: [] });
    expect(scan.files.some((f) => /lcards-test-(fake|set|big)/.test(f.file))).toBe(false);
});

test('fonts: save checks the record, bumps the revision, tells dashboards and feeds the stylesheet', async () => {
    const events = [];
    await client.subscribe({ type: 'subscribe_events', event_type: 'lcards_event' }, (ev) => events.push(ev?.data ?? ev));
    const rev = (await client.call({ type: 'lcards/fonts/get' })).record.revision;

    expect(await errorCode(client.call({ type: 'lcards/fonts/save', fonts: { ...before, lcards_swiss_911: { aliases: ['Antonio'] } } }))).toBe('bad_record');

    const fonts = {
        ...before,
        [KEY]: {
            name: 'LCARdS test', aliases: ['LCARdS Test Face'],
            faces: [{ file: FILE, weight: 400, style: 'normal' }],
            metrics: { size_adjust: 110 },
        },
    };
    const saved = (await client.call({ type: 'lcards/fonts/save', fonts })).record;
    expect(saved.revision).toBe(rev + 1);
    await expect.poll(() => events.some((e) => e?.action === 'fonts_changed' && e?.revision === saved.revision)).toBe(true);

    const got = await client.call({ type: 'lcards/fonts/get' });
    expect(got.record.fonts[KEY].aliases).toEqual(['LCARdS Test Face']);
    expect(got.files[FILE].size).toBe(ANTONIO.length);

    const sheet = await css();
    expect(sheet.status).toBe(200);
    expect(sheet.headers.get('content-type')).toMatch(/text\/css/);
    expect(sheet.headers.get('cache-control')).toBe('no-cache');
    const faces = sheet.text.split('@font-face').filter((b) => b.includes(`/lcards-user/fonts/${FILE}?m=`));
    expect(faces.map((b) => b.match(/font-family: '([^']+)'/)?.[1])).toEqual([KEY, 'LCARdS Test Face']);
    expect(faces[0]).toContain('size-adjust: 110%;');
    // unchanged: a 304 for the same ETag
    expect((await css({ 'If-None-Match': sheet.headers.get('etag') })).status).toBe(304);
    // the file the stylesheet names is served (no login, like every font file)
    const fileUrl = faces[0].match(/url\('([^']+)'\)/)?.[1];
    expect((await fetch(`${HA_URL}${fileUrl}`)).status).toBe(200);

    // the list for native apps (the voice skin): the font with its TTF, a URL that downloads,
    // and the fonts LCARdS ships after the user's own
    const native = await client.call({ type: 'lcards/fonts/native' });
    const mine = native.fonts.find((f) => f.key === KEY);
    expect(mine).toMatchObject({ name: 'LCARdS test', group: 'My fonts', size_adjust: 110 });
    expect((await fetch(`${HA_URL}${mine.faces[0].url}`)).status).toBe(200);
    expect(native.fonts.find((f) => f.key === 'lcards_michroma')?.faces[0].url).toMatch(/^\/lcards\/fonts\/michroma-regular\.ttf\?v=/);
    expect(native.fonts.some((f) => f.key === 'Antonio')).toBe(false);
});

test('fonts: deleting a file a font uses needs force; the font then draws as Antonio', async () => {
    expect(await errorCode(client.call({ type: 'lcards/fonts/delete', file: FILE }))).toBe('in_use');
    expect(await errorCode(client.call({ type: 'lcards/fonts/delete', file: '../configuration.yaml' }))).toBe('invalid_file');
    const done = await client.call({ type: 'lcards/fonts/delete', file: FILE, force: true });
    expect(done.used_by).toEqual([KEY]);
    const scan = await client.call({ type: 'lcards/fonts/scan' });
    expect(scan.missing).toContain(FILE);
    const sheet = await css();
    const face = sheet.text.split('@font-face').find((b) => b.includes(`'${KEY}'`));
    expect(face).toMatch(/\/lcards\/fonts\/antonio-variablefont_wght-webfont\.woff2/);
    expect(await errorCode(client.call({ type: 'lcards/fonts/delete', file: FILE }))).toBe('not_found');
});

test('fonts: a non-admin reads fonts but cannot upload, save, scan or delete', async () => {
    await withNonAdminUser(client, async (user) => {
        const got = await user.call({ type: 'lcards/fonts/get' });
        expect(got.record.version).toBe(1);
        expect(await errorCode(user.call({ type: 'lcards/fonts/scan' }))).toBe('unauthorized');
        expect(await errorCode(user.call({ type: 'lcards/fonts/save', fonts: {} }))).toBe('unauthorized');
        expect(await errorCode(user.call({ type: 'lcards/fonts/delete', file: FILE }))).toBe('unauthorized');
        const res = await upload(user._token, 'lcards-test-user.ttf', ANTONIO);
        expect(res.status).toBe(403);
        expect(res.body?.code).toBe('not_admin');
    });
});

/**
 * Step 3 in Home Assistant's own frontend: every page (Settings here, no dashboard)
 * links lcards-fonts.css and the user fonts stylesheet; a shipped family works in Home
 * Assistant's own elements; a save while the page is open reaches it (fonts_changed)
 * and the bring-your-own key then draws the user's file.
 */
test('fonts: on a Home Assistant page the stylesheets are linked and a save reaches the open page', async ({ page }) => {
    await client.call({ type: 'lcards/fonts/delete', file: FILE, force: true }).catch(() => {});
    expect((await upload(TOKEN, FILE, ANTONIO)).status).toBe(200);
    await page.addInitScript(({ token, hassUrl }) => {
        localStorage.setItem('hassTokens', JSON.stringify({
            access_token: token, token_type: 'Bearer', expires_in: 1e9, hassUrl,
            clientId: `${hassUrl}/`, expires: Date.now() + 1e12, refresh_token: '',
        }));
    }, { token: TOKEN, hassUrl: HA_URL });
    await page.goto('/config/info');
    await page.waitForFunction(() => !!document.getElementById('lcards-user-fonts') && !!document.getElementById('lcards-fonts-all'), null, { timeout: 30_000 });
    await page.waitForFunction(() => window.lcards?.core?.integrationService?.available === true || !!window.lcards?.core?.assetManager?._fontSettings, null, { timeout: 30_000 });

    const width = (family) => page.evaluate(async (f) => {
        await document.fonts.load(`40px ${f}`);
        const c = document.createElement('canvas').getContext('2d');
        c.font = `40px ${f}`;
        return c.measureText('LCARS 47').width;
    }, family);
    // a shipped family in a plain element on a page without LCARdS cards
    expect(await page.evaluate(async () => { await document.fonts.load('40px lcards_michroma'); return document.fonts.check('40px lcards_michroma'); })).toBe(true);

    // assign the uploaded Antonio file to Swiss 911, at 150%: the open page follows
    const href = () => page.evaluate(() => document.getElementById('lcards-user-fonts')?.getAttribute('href'));
    const saved = (await client.call({ type: 'lcards/fonts/save', fonts: { ...before, lcards_swiss_911: { aliases: [], faces: [{ file: FILE, weight: 400, style: 'normal' }], metrics: { size_adjust: 150 } } } })).record;
    await expect.poll(href, { timeout: 15_000 }).toBe(`/api/lcards/fonts.css?r=${saved.revision}`);
    await expect.poll(async () => Math.round((await width("'lcards_swiss_911'")) / (await width('Antonio')) * 100), { timeout: 15_000 }).toBe(150);
    // the record reached the page too (the pickers read it)
    expect(await page.evaluate(() => window.lcards.core.assetManager.listFonts().find((f) => f.key === 'lcards_swiss_911')?.installed)).toBe(true);
});

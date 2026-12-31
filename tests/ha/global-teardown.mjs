/**
 * After the Layer C run: leave the dev Home Assistant without an alert. The lab
 * tablets and every later measurement look at the same server, and a page in an alert
 * mode re-processes every card on each navigation (2026-12-11: a run that ended in red
 * alert skewed a performance measurement taken right after it).
 */
import { HAClient, readToken, ensureGreenAlert } from './ha-client.mjs';

export default async function globalTeardown() {
    const token = readToken();
    if (!token) return;
    const client = await HAClient.connect(token);
    try {
        // 15 s of green: long enough for a slow tablet's late write of the last alert
        await ensureGreenAlert(client, 60_000, 15_000);
        await clearTestDeviceRecords(client);
    } finally {
        client.close();
    }
}

/**
 * Remove the device records this run's headless pages left: seen in the last three hours,
 * from headless Chrome, and holding nothing but who they are (name, last seen, user agent,
 * owner). A record with settings in it is kept, whoever made it.
 * @param {HAClient} client
 * @returns {Promise<number>} how many were removed
 */
export async function clearTestDeviceRecords(client) {
    let removed = 0;
    try {
        const { devices } = await client.call({ type: 'lcards/storage/devices/list' });
        const since = Date.now() - 3 * 3600_000;
        for (const [id, d] of Object.entries(devices ?? {})) {
            if (!/HeadlessChrome/.test(d.user_agent ?? '') || d.key_count > 4 || !(Date.parse(d.last_seen) >= since)) continue;
            const done = await client.call({ type: 'lcards/storage/devices/clear', device_id: id });
            if (done?.removed) removed++;
        }
    } catch { /* an older integration, or no administrator: nothing to remove */ }
    return removed;
}

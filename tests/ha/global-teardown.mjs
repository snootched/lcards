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
        await ensureGreenAlert(client);
    } finally {
        client.close();
    }
}

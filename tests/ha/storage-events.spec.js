/**
 * @fileoverview The `storage_events` capability: a shared setting saved or deleted on one page is
 * announced to every other by its name (never its value), and a user's or a device's own record is not.
 */
import { test, expect } from '@playwright/test';
import { HAClient, readToken } from './ha-client.mjs';

const KEYS = ['lcards_test_events_a', 'lcards_test_events_b'];

test('storage_changed names the shared keys that changed, not their values and no scoped record', async () => {
    const client = await HAClient.connect(readToken());
    /** @type {any[]} */
    const heard = [];
    const stop = await client.subscribe({ type: 'lcards/subscribe' }, (/** @type {any} */ e) => { if (e.action === 'storage_changed') heard.push(e); });
    try {
        expect((await client.call({ type: 'lcards/info' })).capabilities).toContain('storage_events');
        await client.call({ type: 'lcards/storage/set', data: { [KEYS[0]]: 'secret', [KEYS[1]]: 1, _device_lcards_test_events: { a: 1 } } });
        await client.call({ type: 'lcards/storage/delete', key: KEYS[0] });
        await client.call({ type: 'lcards/storage/delete', key: KEYS[0] }); // (not there any more: nothing to say)
        await client.call({ type: 'lcards/storage/delete', key: '_device_lcards_test_events' });
        await client.call({ type: 'lcards/storage/delete_many', keys: [KEYS[1]] });
        await expect.poll(() => heard.length).toBe(3);
        expect(heard.map((e) => e.keys)).toEqual([KEYS, [KEYS[0]], [KEYS[1]]]);
        expect(JSON.stringify(heard)).not.toContain('secret');
        expect(JSON.stringify(heard)).not.toContain('_device_');
    } finally {
        await stop();
        await client.call({ type: 'lcards/storage/delete_many', keys: [...KEYS, '_device_lcards_test_events'] });
        client.close();
    }
});

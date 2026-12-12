// Ask the dev HA for lcards/info capabilities and a device palette: node scripts/_tmp_palette_ws.mjs [device name]
import { HAClient, readToken } from '../tests/ha/ha-client.mjs';
const c = await HAClient.connect(readToken());
const info = await c.call({ type: 'lcards/info' });
console.log('capabilities', info.capabilities);
const devices = await c.call({ type: 'lcards/storage/devices/list' });
console.log('devices', [...new Set(Object.values(devices.devices).map((d) => d.display_name))].filter((n) => n !== 'Chrome-Linux'));
const name = process.argv[2];
if (name) console.log(JSON.stringify(await c.call({ type: 'lcards/palette/get', device_name: name })));
c.close();

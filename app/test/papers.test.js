// A vendor cannot be approved on a tick alone: both licences, each with a number and a photo, must be there.
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import { start } from './helpers.js';

test('both licences are needed before approval, and only an admin can open the photos', async () => {
  const T = await start(); try {
    const K = { 'x-admin-key': T.env.ADMIN_KEY }, jpg = new Uint8Array(3000).fill(7); jpg.set([0xff, 0xd8, 0xff, 0xe0]);
    const r0 = await worker.fetch(new Request('https://x.test/api/auth/apply', { method: 'POST', headers: { 'x-app': '1', 'x-for': 'vendor' }, body: JSON.stringify({ phone: '9800000001', pin: '482913', name: 'Asha', business: 'ABC Water', city: 'Pune', size: 5, agree: true }) }), T.env), cookie = r0.headers.get('set-cookie').split(';')[0];
    const call = async (method, path, body, h = {}) => { const r = await worker.fetch(new Request('https://x.test/api/' + path, { method, body, headers: { 'x-app': '1', ...h } }), T.env); return { status: r.status, type: r.headers.get('content-type'), r }; };
    const send = (kind, number, body = jpg, h = { cookie, 'x-for': 'vendor' }) => call('POST', 'vendor-paper?kind=' + kind, body, { ...h, 'x-number': encodeURIComponent(number) });
    const row = async () => (await (await call('GET', 'admin/list', undefined, K)).r.json()).vendors[0], approve = async () => (await call('POST', 'admin/vendor', JSON.stringify({ id: (await row()).id, action: 'approve' }), K)).status;
    assert.equal(await approve(), 409, 'the tick alone is not enough');
    assert.equal((await send('fssai', '12345')).status, 400); assert.equal((await send('fssai', '12345678901234', new TextEncoder().encode('<script>'.repeat(50)))).status, 400); assert.equal((await send('other', '12345678901234')).status, 400); assert.equal((await send('fssai', '12345678901234', new Uint8Array(900001).fill(255))).status, 413); assert.equal((await send('fssai', '12345678901234', jpg, {})).status, 401);
    assert.equal((await send('fssai', '1234 5678 9012 34')).status, 200); assert.equal(await approve(), 409, 'one is not enough'); assert.equal((await send('municipal', 'नपा/2026/77')).status, 200);
    const v = await row(); assert.deepEqual(v.docs.map((d) => [d.kind, d.number]), [['fssai', '12345678901234'], ['municipal', 'नपा/2026/77']]);
    const at = `admin/doc?id=${v.id}&kind=fssai`, p = await call('GET', at, undefined, K); assert.equal(p.type, 'image/jpeg'); assert.equal((await p.r.arrayBuffer()).byteLength, 3000);
    assert.equal((await call('GET', at)).status, 401); assert.equal((await call('GET', at, undefined, { cookie, 'x-for': 'vendor' })).status, 401, 'not even a vendor');
    assert.equal(await approve(), 200); assert.equal((await row()).status, 'Active');
  } finally { await T.stop(); }
});

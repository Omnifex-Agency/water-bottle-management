import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './helpers.js';
const P = 'blue jar 2027 pune';
test('admins have their own login, and nothing else opens the admin site', async () => {
  const T = await start('2027-01-01', 10); try {
    const v = T.app(), a = T.app(), K = T.env.ADMIN_KEY, bad = async (x, p, b, s) => assert.equal((await x.try('POST', 'admin/' + p, b)).status, s, p + JSON.stringify(b)), list = async (x) => (await x.try('GET', 'admin/list')).status;
    await v.post('auth/apply', { phone: '9800000001', pin: '482913', name: 'Asha', business: 'ABC Water', city: 'Pune', size: 100, agree: true }); await T.papers('9800000001');
    assert.equal(await list(a), 401); assert.equal(await list(v), 401); await bad(a, 'login', { phone: '9800000001', password: '482913' }, 401);
    const me = { phone: '9800000050', name: 'Owner', password: P };
    await bad(a, 'setup', { ...me, key: 'wrong' }, 401); await bad(a, 'setup', me, 401); await bad(a, 'setup', { ...me, key: K, password: 'short' }, 400); await bad(a, 'setup', { ...me, key: K, password: '1234567890' }, 400);
    await a.post('admin/setup', { ...me, key: ` ${K} ` }); const l = await a.get('admin/list'), id = l.vendors[0].id; assert.equal(l.name, 'Owner'); assert.ok(!/pass_|code_hash/.test(JSON.stringify(l)));
    await bad(a, 'vendor', { id, action: 'constructor' }, 409); await bad(a, 'vendor', { id, action: 'refuse' }, 400);
    await a.post('admin/vendor', { id, action: 'approve' }); await v.get('vendor/home'); await bad(a, 'vendor', { id, action: 'approve' }, 409);
    await a.post('admin/vendor', { id, action: 'suspend', reason: 'Asked us' }); const { code } = await a.post('admin/reset', { phone: '9800000001' });
    const log = (await a.get('admin/list')).log; assert.deepEqual(log.map((x) => x.action), ['reset', 'suspend', 'approve', 'joined']); assert.ok(log.every((x) => x.by_name === 'Owner')); assert.ok(!JSON.stringify(log).includes(code));
    // A second admin joins with a code. The code works once, and not after a day.
    const b = T.app(), two = { phone: '9800000051', name: 'Ravi', password: P + ' two' }, inv = await a.post('admin/add', two); await bad(b, 'login', two, 401); T.at('2027-01-02', 11); await bad(b, 'setup', { ...two, key: inv.code }, 401);
    const inv2 = await a.post('admin/add', two); await bad(b, 'setup', { ...two, phone: '9800000050', key: inv2.code }, 401); await b.post('admin/setup', { ...two, key: inv2.code }); assert.equal(await list(b), 200); await bad(T.app(), 'setup', { ...two, key: inv2.code }, 401); await bad(a, 'add', two, 409);
    // Removing an admin signs them out at once. Nobody removes themself.
    const ids = Object.fromEntries((await a.get('admin/list')).admins.map((x) => [x.name, x.id])); await bad(a, 'remove', { id: ids.Owner }, 409); await a.post('admin/remove', { id: ids.Ravi }); assert.equal(await list(b), 401); await bad(b, 'login', two, 401);
    // Sign out ends the pass. Five wrong passwords lock the login, even for the right one. The key opens it again.
    await a.post('admin/logout'); assert.equal(await list(a), 401); await a.post('admin/login', me); assert.equal(await list(a), 200);
    const g = T.app(); for (let i = 0; i < 5; i++) await bad(g, 'login', { ...me, password: 'wrong wrong ' + i }, 401); await bad(g, 'login', me, 429); T.at('2027-01-02', 12); await g.post('admin/login', me);
    await T.app().post('admin/setup', { ...me, password: 'a new long password', key: K }); assert.equal(await list(a), 401); await bad(a, 'login', me, 401); await a.post('admin/login', { ...me, password: 'a new long password' }); T.at('2027-02-05', 10); assert.equal(await list(a), 401);
    // A user name works like a mobile number, in small or big letters. Easy passwords do not.
    const n = T.app(), un = { phone: 'Admin', name: 'Admin', password: P }, c3 = (await a.try('POST', 'admin/add', un, { 'x-admin-key': K })).code; await bad(n, 'setup', { ...un, key: c3, password: 'admin12345' }, 400); await n.post('admin/setup', { ...un, key: c3 }); await T.app().post('admin/login', { phone: ' admin ', password: P }); await bad(T.app(), 'login', { phone: 'ad min', password: P }, 400);
  } finally { await T.stop(); }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { start, shop, addC, joinC, id } from './helpers.js';

test('vendor must be approved, and vendors never see each other', async (t) => {
  const T = await start(); t.after(T.stop); const a = T.app(); await a.post('auth/apply', { phone: '9811111111', pin: '482913', name: 'X', business: 'New One', city: 'Pune', agree: true });
  assert.equal((await a.try('GET', 'vendor/home')).status, 403); assert.equal((await a.try('GET', 'admin/list', null, { 'x-admin-key': 'wrong' })).status, 401);
  const v1 = await T.vendor(), v2 = await T.vendor('9800000009', 'Other Water'); await v1.post('vendor/setting', { key: 'price', value: 2000 }); const c = await addC(v1);
  assert.equal((await v2.try('GET', 'vendor/customer?id=' + c)).status, 404); assert.equal((await v2.try('POST', 'vendor/customer/invite', { id: c })).status, 404); assert.equal((await v2.get('vendor/customers')).customers.length, 0);
  assert.equal((await v1.try('POST', 'vendor/setting', { key: '__proto__', value: 1 })).status, 400); assert.equal((await T.app().try('GET', 'vendor/home')).status, 401);
});
test('wrong PIN locks after 5 tries; wrong invite code stops working', async (t) => {
  const T = await start(); t.after(T.stop); const v = await T.vendor(), x = T.app(); for (let i = 0; i < 5; i++) assert.equal((await x.try('POST', 'auth/login', { phone: '9800000001', pin: '111222' })).status, 401);
  assert.equal((await x.try('POST', 'auth/login', { phone: '9800000001', pin: '482913' })).status, 429); T.at('2027-01-01', 21.5); assert.equal((await x.try('POST', 'auth/login', { phone: '9800000001', pin: '482913' })).status, 200);
  const r = await v.post('vendor/rider/add', { name: 'R', phone: '9800000002' }); const bad = r.code === '123987' ? '123988' : '123987'; for (let i = 0; i < 5; i++) await T.app().try('POST', 'auth/invite', { role: 'rider', phone: '9800000002', code: bad, pin: '739102' });
  assert.equal((await T.app().try('POST', 'auth/invite', { role: 'rider', phone: '9800000002', code: r.code, pin: '739102' })).status, 401);
});

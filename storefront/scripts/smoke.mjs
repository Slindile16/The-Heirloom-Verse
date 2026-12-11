import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { defaultOption, personalizationFields } from '../dist/catalogue-model.js';

// Run against a disposable development stack. All account/order details are fictional.
const base = process.env.SMOKE_BASE_URL || 'http://localhost:3000';
const cookies = new Map();
async function request(path, { method = 'GET', data, headers = {}, expected = 200 } = {}) {
  const response = await fetch(new URL(path, base), {
    method,
    headers: {
      Cookie: [...cookies].map(([key, value]) => `${key}=${value}`).join('; '),
      ...(data === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...headers,
    },
    body: data === undefined ? undefined : JSON.stringify(data),
    signal: AbortSignal.timeout(20000),
  });
  for (const entry of response.headers.getSetCookie()) {
    const pair = entry.split(';')[0];
    const index = pair.indexOf('=');
    cookies.set(pair.slice(0, index), pair.slice(index + 1));
  }
  const text = await response.text();
  assert.equal(response.status, expected, `${method} ${path}: ${text.slice(0, 300)}`);
  return response.headers.get('content-type')?.includes('application/json') ? JSON.parse(text) : text;
}

assert.equal((await request('/api/health')).mode, 'integrated');
assert.match(await request('/'), /Heirloom/i);
await request('/api/account/orders', { expected: 401 });

const catalogue = await request('/catalogue.json');
const product = catalogue.find(p => !p.hidden && !p.components?.length && !personalizationFields(p).length);
assert.ok(product, 'Catalogue must include a non-personalised demo design');
const selections = [{ id: product.id, option: defaultOption(catalogue, product), quantity: 1 }];

const email = `smoke-${randomUUID()}@example.test`;
const password = `Local-test-${randomUUID()}`;
const registered = await request('/api/auth/register', {
  method: 'POST', expected: 201,
  data: { email, password, firstName: 'Demo', lastName: 'Recruiter' },
});
assert.equal(registered.user.email, email);
assert.equal((await request('/api/auth/me')).user.id, registered.user.id);
await request('/api/auth/logout', { method: 'POST' });
assert.equal((await request('/api/auth/me')).user, null);
await request('/api/auth/login', { method: 'POST', data: { email, password } });

await request(`/api/reviews/${encodeURIComponent(product.id)}`, {
  method: 'POST', data: { name: 'Demo Recruiter', rating: 5, comment: 'Fictional smoke test review.' },
});
const review = await request(`/api/reviews/${encodeURIComponent(product.id)}`);
assert.equal(review.ownReview.comment, 'Fictional smoke test review.');

const data = {
  selections,
  customer: {
    firstName: 'Demo', lastName: 'Recruiter', email,
    address: '1 Fictional Demo Road', city: 'Benoni', postalCode: '1501',
    province: 'Gauteng', acknowledged: true,
  },
};
const headers = { 'Idempotency-Key': randomUUID() };
const { order } = await request('/api/orders', { method: 'POST', data, headers, expected: 201 });
assert.ok(order.id);
assert.equal((await request('/api/orders', { method: 'POST', data, headers })).order.id, order.id);
const history = await request('/api/account/orders');
assert.equal(history.orders.filter(item => item.id === order.id).length, 1);

let receipt;
for (let attempt = 0; attempt < 60; attempt++) {
  receipt = await request(`/api/orders/${order.id}`);
  if (receipt.order.status === 'PAID' && receipt.delivery) break;
  await delay(500);
}
assert.equal(receipt.order.status, 'PAID', 'Payment event must complete');
assert.ok(receipt.delivery, 'Delivery event must complete');
await request(`/api/reviews/${encodeURIComponent(product.id)}`, { method: 'DELETE' });
console.log('PASS: fresh-schema accounts, login, reviews, checkout, duplicate protection, order history and payment/delivery events');

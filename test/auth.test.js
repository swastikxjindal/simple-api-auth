import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from '../src/app.js';
import { openStore } from '../src/storage/database.js';

async function fixture(t, options) {
  const store = openStore(':memory:');
  const server = createApp(store, options);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    store.close();
  });
  const base = 'http://127.0.0.1:' + server.address().port + '/api/auth/';
  return {
    post: (path, body) => fetch(base + path, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    }),
    me: token => fetch(base + 'me', { headers: { Authorization: 'Bearer ' + token } }),
  };
}

test('signup, duplicate account, login and bearer-token lookup', async t => {
  const api = await fixture(t);
  const body = { email: ' Demo@Example.com ', password: 'a-test-only-password' };
  assert.equal((await api.post('signup', { ...body, password: 'short' })).status, 400);
  const created = await api.post('signup', body);
  assert.equal(created.status, 201);
  assert.deepEqual(await created.json(), { user: { id: 1, email: 'demo@example.com' } });
  assert.equal((await api.post('signup', body)).status, 409);
  assert.equal((await api.post('login', { ...body, password: 'incorrect' })).status, 401);
  const login = await api.post('login', body);
  assert.equal(login.status, 200);
  const { accessToken } = await login.json();
  const me = await api.me(accessToken);
  assert.equal(me.status, 200);
  assert.equal((await me.json()).user.email, 'demo@example.com');
  assert.equal((await api.me('invalid')).status, 401);
});

test('each route has its own fixed window and resets at the clock boundary', async t => {
  let time = 59_100;
  const api = await fixture(t, { now: () => time });
  for (const [route, limit] of [['signup', 5], ['login', 10]]) {
    for (let attempt = 1; attempt <= limit; attempt++) {
      const accepted = await api.post(route, {});
      assert.equal(accepted.status, 400);
      assert.equal(accepted.headers.get('x-ratelimit-remaining'), String(limit - attempt));
    }
    const blocked = await api.post(route, {});
    assert.equal(blocked.status, 429);
    assert.equal(blocked.headers.get('retry-after'), '1');
    assert.equal(blocked.headers.get('x-ratelimit-reset'), '60');
  }
  time = 60_000;
  for (const route of ['login', 'signup']) {
    assert.equal((await api.post(route, {})).status, 400);
  }
});

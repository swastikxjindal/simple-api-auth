import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createApp } from '../src/app.js';
import { openStore } from '../src/storage/database.js';

async function fixture(t) {
  const store = openStore(':memory:');
  const server = createApp(store);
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
  };
}

test('signup and login', async t => {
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
  assert.ok((await login.json()).accessToken);
});

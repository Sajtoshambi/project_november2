// Futtatás: npm test  (memóriabeli SQLite adatbázissal, külön DB-fájl nélkül)
process.env.DATABASE_URL = ':memory:';
process.env.JWT_SECRET = 'test-secret';

import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';

const { sqlite, db } = await import('../src/db/index.js');
const { users } = await import('../src/db/schema.js');
const { createApp } = await import('../src/app.js');

sqlite.exec(`
  CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL, name TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'visitor', created_at INTEGER NOT NULL);
  CREATE TABLE classes (
    id INTEGER PRIMARY KEY AUTOINCREMENT, subject TEXT NOT NULL, teacher TEXT NOT NULL,
    room TEXT NOT NULL, start_time INTEGER NOT NULL, end_time INTEGER NOT NULL,
    capacity INTEGER NOT NULL, created_at INTEGER NOT NULL,
    CONSTRAINT classes_time_check CHECK (end_time > start_time),
    CONSTRAINT classes_capacity_check CHECK (capacity > 0));
  CREATE TABLE registrations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL,
    CONSTRAINT registrations_user_class_unique UNIQUE (user_id, class_id));
`);

let server, base;
before(async () => {
  server = createApp().listen(0);
  base = `http://localhost:${server.address().port}`;
  db.insert(users)
    .values({ email: 'admin@test.hu', name: 'Admin', role: 'admin', passwordHash: bcrypt.hashSync('Admin1234', 4) })
    .run();
});
after(() => server.close());

const api = async (method, path, { token, body } = {}) => {
  const res = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, data: text ? JSON.parse(text) : null };
};

const future = (h, m = 0) => new Date(Date.now() + 7 * 864e5 + h * 36e5 + m * 6e4).toISOString();
const mkVisitor = async (n) =>
  (await api('POST', '/api/auth/register', {
    body: { email: `v${n}@test.hu`, password: 'jelszo1234', name: `Látogató ${n}` },
  })).data.token;

test('regisztráció, bejelentkezés, rossz jelszó', async () => {
  const reg = await api('POST', '/api/auth/register', {
    body: { email: 'a@test.hu', password: 'jelszo1234', name: 'Aladár' },
  });
  assert.equal(reg.status, 201);
  assert.equal(reg.data.user.role, 'visitor');

  const dup = await api('POST', '/api/auth/register', {
    body: { email: 'A@test.hu', password: 'jelszo1234', name: 'Aladár' },
  });
  assert.equal(dup.status, 409);

  const bad = await api('POST', '/api/auth/login', { body: { email: 'a@test.hu', password: 'rossz' } });
  assert.equal(bad.status, 401);

  const ok = await api('POST', '/api/auth/login', { body: { email: 'a@test.hu', password: 'jelszo1234' } });
  assert.equal(ok.status, 200);
  assert.ok(ok.data.token);
});

test('látogató nem hozhat létre órát, token nélkül 401', async () => {
  const t = await mkVisitor(1);
  const body = { subject: 'X', teacher: 'Y', room: 'Z9', startTime: future(1), endTime: future(2), capacity: 5 };
  assert.equal((await api('POST', '/api/classes', { token: t, body })).status, 403);
  assert.equal((await api('GET', '/api/classes')).status, 401);
});

test('teremütközés, kapacitás, visszamondás, törlés', async () => {
  const admin = (await api('POST', '/api/auth/login', { body: { email: 'admin@test.hu', password: 'Admin1234' } })).data.token;

  const base1 = { subject: 'Matek', teacher: 'Kiss', room: 'A1', startTime: future(9), endTime: future(10), capacity: 1 };
  const c1 = await api('POST', '/api/classes', { token: admin, body: base1 });
  assert.equal(c1.status, 201);

  // ugyanaz a terem, átfedő idő (kis- és nagybetű eltérés sem számít)
  const clash = await api('POST', '/api/classes', {
    token: admin,
    body: { ...base1, subject: 'Fizika', room: 'a1', startTime: future(9, 30), endTime: future(10, 30) },
  });
  assert.equal(clash.status, 409);
  assert.equal(clash.data.code, 'ROOM_CONFLICT');

  // közvetlenül utána kezdődő óra NEM ütközik
  const adjacent = await api('POST', '/api/classes', {
    token: admin,
    body: { ...base1, subject: 'Töri', startTime: future(10), endTime: future(11) },
  });
  assert.equal(adjacent.status, 201);

  // kapacitás = 1
  const v1 = await mkVisitor(10);
  const v2 = await mkVisitor(11);
  const id = c1.data.id;
  assert.equal((await api('POST', `/api/registrations/${id}`, { token: v1 })).status, 201);
  assert.equal((await api('POST', `/api/registrations/${id}`, { token: v1 })).data.code, 'ALREADY_REGISTERED');
  const full = await api('POST', `/api/registrations/${id}`, { token: v2 });
  assert.equal(full.status, 409);
  assert.equal(full.data.code, 'CLASS_FULL');

  const list = await api('GET', '/api/classes', { token: v1 });
  const row = list.data.find((c) => c.id === id);
  assert.equal(row.freeSeats, 0);
  assert.equal(row.isRegistered, true);

  // visszamondás után a másik jelentkezhet
  assert.equal((await api('DELETE', `/api/registrations/${id}`, { token: v1 })).status, 204);
  assert.equal((await api('POST', `/api/registrations/${id}`, { token: v2 })).status, 201);
  assert.equal((await api('GET', '/api/registrations/me', { token: v2 })).data.length, 1);

  // törlés -> jelentkezések is törlődnek
  assert.equal((await api('DELETE', `/api/classes/${id}`, { token: admin })).status, 204);
  assert.equal((await api('GET', '/api/registrations/me', { token: v2 })).data.length, 0);
});

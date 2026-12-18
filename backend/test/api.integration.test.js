import 'dotenv/config';
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import app from '../app.js';
import User from '../models/User.js';
import Task from '../models/Task.js';
import Activity from '../models/Activity.js';

const testDbName = process.env.MONGODB_TEST_DB || 'taskflow_test';
let server, baseUrl, testUser, otherUser, cookie;
const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
const email = `taskflow-test-${suffix}@example.test`;
const password = 'Test-Only-Password-123!';
const validTask = () => ({ title: `Integration task ${suffix}`, description: 'Persisted test description', category: 'Assignment', priority: 'High', status: 'Pending', startBy: '2026-12-18', dueDate: '2026-12-20' });

async function request(path, { method = 'GET', body, withCookie = true } = {}) {
  const headers = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (withCookie && cookie) headers.cookie = cookie;
  const response = await fetch(`${baseUrl}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  const raw = await response.text();
  return { status: response.status, headers: response.headers, body: raw ? JSON.parse(raw) : null };
}

before(async () => {
  assert.ok(process.env.MONGODB_URI, 'Set MONGODB_URI in backend/.env or the environment before running integration tests.');
  assert.ok(process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 32, 'JWT_SECRET must be at least 32 characters.');
  await mongoose.connect(process.env.MONGODB_URI, { dbName: testDbName, serverSelectionTimeoutMS: 10000 });
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => { server.once('listening', resolve); server.once('error', reject); });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (testUser) {
    await Promise.all([
      Activity.deleteMany({ owner: testUser._id }),
      Task.deleteMany({ owner: testUser._id }),
      User.deleteOne({ _id: testUser._id })
    ]);
  }
  if (otherUser) {
    await Promise.all([
      Activity.deleteMany({ owner: otherUser._id }),
      Task.deleteMany({ owner: otherUser._id }),
      User.deleteOne({ _id: otherUser._id })
    ]);
  }
  if (server) await new Promise((resolve) => server.close(resolve));
  await mongoose.disconnect();
});

test('auth, validation, task CRUD, statuses, activity feed, and MongoDB persistence', async () => {
  const unauthenticated = await request('/api/tasks');
  assert.equal(unauthenticated.status, 401);
  assert.equal(unauthenticated.body.error.code, 'AUTH_REQUIRED');

  const invalidRegistration = await request('/api/auth/register', { method: 'POST', withCookie: false, body: { name: 'A', email, password: 'short' } });
  assert.equal(invalidRegistration.status, 400);
  assert.equal(invalidRegistration.body.error.code, 'VALIDATION_ERROR');

  const registration = await request('/api/auth/register', { method: 'POST', withCookie: false, body: { name: 'TaskFlow Integration', email, password } });
  assert.equal(registration.status, 201);
  assert.equal(registration.body.user.email, email);
  assert.match(registration.headers.get('set-cookie') || '', /HttpOnly/i);
  cookie = (registration.headers.get('set-cookie') || '').split(';')[0];
  testUser = await User.findOne({ email });
  assert.ok(testUser);

  const wrongPassword = await request('/api/auth/login', { method: 'POST', withCookie: false, body: { email, password: 'incorrect-password' } });
  assert.equal(wrongPassword.status, 401);
  assert.equal(wrongPassword.body.error.code, 'INVALID_CREDENTIALS');

  const login = await request('/api/auth/login', { method: 'POST', withCookie: false, body: { email, password } });
  assert.equal(login.status, 200);
  cookie = (login.headers.get('set-cookie') || '').split(';')[0];

  const invalidTask = await request('/api/tasks', { method: 'POST', body: { ...validTask(), title: 'x', dueDate: 'bad-date' } });
  assert.equal(invalidTask.status, 400);
  assert.equal(invalidTask.body.error.code, 'INVALID_DATE');
  const unknownField = await request('/api/tasks', { method: 'POST', body: { ...validTask(), owner: 'injected' } });
  assert.equal(unknownField.status, 400);
  assert.equal(unknownField.body.error.code, 'UNKNOWN_FIELD');
  const invalidJson = await fetch(`${baseUrl}/api/tasks`, { method: 'POST', headers: { cookie, 'content-type': 'application/json' }, body: '{invalid' });
  assert.equal(invalidJson.status, 400);
  assert.equal((await invalidJson.json()).error.code, 'INVALID_JSON');

  const created = await request('/api/tasks', { method: 'POST', body: validTask() });
  assert.equal(created.status, 201);
  const taskId = created.body._id;
  assert.ok(await Task.findOne({ _id: taskId, owner: testUser._id }), 'created task is persisted in the test database');

  const listed = await request('/api/tasks');
  assert.equal(listed.status, 200);
  assert.ok(listed.body.some((task) => task._id === taskId));
  const read = await request(`/api/tasks/${taskId}`);
  assert.equal(read.status, 200);
  assert.equal(read.body.description, 'Persisted test description');

  const updated = await request(`/api/tasks/${taskId}`, { method: 'PUT', body: { ...validTask(), title: `Updated ${suffix}`, description: 'Updated persisted description' } });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.title, `Updated ${suffix}`);
  const invalidUpdate = await request(`/api/tasks/${taskId}`, { method: 'PUT', body: { startBy: '2026-12-25', dueDate: '2026-12-20' } });
  assert.equal(invalidUpdate.status, 400);

  for (const status of ['In Progress', 'Completed', 'Pending']) {
    const changed = await request(`/api/tasks/${taskId}/status`, { method: 'PATCH', body: { status } });
    assert.equal(changed.status, 200);
    assert.equal(changed.body.status, status);
  }
  const invalidStatus = await request(`/api/tasks/${taskId}/status`, { method: 'PATCH', body: { status: 'Archived' } });
  assert.equal(invalidStatus.status, 400);

  const activities = await request('/api/tasks/activities');
  assert.equal(activities.status, 200);
  assert.ok(activities.body.some((activity) => activity.taskId === taskId && activity.action === 'created'));
  assert.ok(activities.body.some((activity) => activity.taskId === taskId && activity.action === 'status_changed'));
  assert.ok(await Activity.exists({ owner: testUser._id, taskId, action: 'status_changed' }));

  const duplicateAccount = await request('/api/auth/register', { method: 'POST', withCookie: false, body: { name: 'Other Test User', email: `other-${suffix}@example.test`, password } });
  assert.equal(duplicateAccount.status, 201);
  otherUser = await User.findOne({ email: `other-${suffix}@example.test` });
  const otherCookie = (duplicateAccount.headers.get('set-cookie') || '').split(';')[0];
  const isolated = await fetch(`${baseUrl}/api/tasks/${taskId}`, { headers: { cookie: otherCookie } });
  assert.equal(isolated.status, 404);

  const deleted = await request(`/api/tasks/${taskId}`, { method: 'DELETE' });
  assert.equal(deleted.status, 204);
  assert.equal(await Task.exists({ _id: taskId, owner: testUser._id }), null);
  assert.ok(await Activity.exists({ owner: testUser._id, taskId, action: 'deleted' }));
  const missing = await request(`/api/tasks/${taskId}`);
  assert.equal(missing.status, 404);

  const logout = await request('/api/auth/logout', { method: 'POST' });
  assert.equal(logout.status, 204);
});

const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');

const TEST_DB = process.env.MONGO_URI_TEST || 'mongodb://127.0.0.1:27017/job-tracker-test';

const alice = { name: 'Alice', email: 'alice@example.com', password: 'secret123' };
const bob = { name: 'Bob', email: 'bob@example.com', password: 'secret456' };

async function registerAndGetToken(user) {
  const res = await request(app).post('/api/auth/register').send(user);
  return res.body.token;
}
const auth = (token) => ({ Authorization: `Bearer ${token}` });

beforeAll(async () => {
  await mongoose.connect(TEST_DB);
});

beforeEach(async () => {
  // Start every test from an empty database
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

describe('Auth', () => {
  test('registers a user and never returns the password', async () => {
    const res = await request(app).post('/api/auth/register').send(alice);
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe(alice.email);
    expect(res.body.user.password).toBeUndefined();
  });

  test('stores a hashed password, not plain text', async () => {
    await request(app).post('/api/auth/register').send(alice);
    const raw = await mongoose.connection.collection('users').findOne({ email: alice.email });
    expect(raw.password).not.toBe(alice.password);
    expect(raw.password.startsWith('$2')).toBe(true);
  });

  test('rejects duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send(alice);
    const res = await request(app).post('/api/auth/register').send(alice);
    expect(res.status).toBe(409);
  });

  test('rejects invalid email and short password with 400', async () => {
    const res = await request(app).post('/api/auth/register').send({ name: 'Al', email: 'nope', password: '123' });
    expect(res.status).toBe(400);
    const fields = res.body.errors.map((e) => e.field);
    expect(fields).toEqual(expect.arrayContaining(['email', 'password']));
  });

  test('rejects object payloads (NoSQL injection attempt) on login', async () => {
    await request(app).post('/api/auth/register').send(alice);
    const res = await request(app).post('/api/auth/login').send({ email: { $gt: '' }, password: { $gt: '' } });
    expect(res.status).toBe(400);
  });

  test('logs in with correct credentials', async () => {
    await request(app).post('/api/auth/register').send(alice);
    const res = await request(app).post('/api/auth/login').send({ email: alice.email, password: alice.password });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  test('rejects a wrong password with 401', async () => {
    await request(app).post('/api/auth/register').send(alice);
    const res = await request(app).post('/api/auth/login').send({ email: alice.email, password: 'wrong-pass' });
    expect(res.status).toBe(401);
  });

  test('GET /me returns the current user for a valid token', async () => {
    const token = await registerAndGetToken(alice);
    const res = await request(app).get('/api/auth/me').set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(alice.email);
  });
});

describe('Applications', () => {
  const sample = { company: 'Acme', role: 'Backend Intern', location: 'Remote' };

  test('rejects access without a token (401)', async () => {
    const res = await request(app).get('/api/applications');
    expect(res.status).toBe(401);
  });

  test('rejects an invalid token (401)', async () => {
    const res = await request(app).get('/api/applications').set(auth('not-a-real-token'));
    expect(res.status).toBe(401);
  });

  test('creates an application with default status "Applied"', async () => {
    const token = await registerAndGetToken(alice);
    const res = await request(app).post('/api/applications').set(auth(token)).send(sample);
    expect(res.status).toBe(201);
    expect(res.body.application.status).toBe('Applied');
    expect(res.body.application.company).toBe('Acme');
  });

  test('validates required fields, enum and link format (400)', async () => {
    const token = await registerAndGetToken(alice);
    const res = await request(app)
      .post('/api/applications')
      .set(auth(token))
      .send({ status: 'Maybe', jobLink: 'ftp://x', salary: -5 });
    expect(res.status).toBe(400);
    const fields = res.body.errors.map((e) => e.field);
    expect(fields).toEqual(expect.arrayContaining(['company', 'role', 'status', 'jobLink', 'salary']));
  });

  test('ignores attempts to set another owner via the body', async () => {
    const tokenA = await registerAndGetToken(alice);
    const tokenB = await registerAndGetToken(bob);
    const bobId = (await request(app).get('/api/auth/me').set(auth(tokenB))).body.user._id;
    const res = await request(app).post('/api/applications').set(auth(tokenA)).send({ ...sample, user: bobId });
    expect(res.status).toBe(201);
    expect(res.body.application.user).not.toBe(bobId);
  });

  test('lists only the logged-in user\'s applications', async () => {
    const tokenA = await registerAndGetToken(alice);
    const tokenB = await registerAndGetToken(bob);
    await request(app).post('/api/applications').set(auth(tokenA)).send(sample);
    await request(app).post('/api/applications').set(auth(tokenB)).send({ company: 'Other', role: 'Dev' });

    const res = await request(app).get('/api/applications').set(auth(tokenA));
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(1);
    expect(res.body.applications[0].company).toBe('Acme');
  });

  test('filters by status and searches by company/role', async () => {
    const token = await registerAndGetToken(alice);
    await request(app).post('/api/applications').set(auth(token)).send({ company: 'Google', role: 'SWE Intern', status: 'Interview' });
    await request(app).post('/api/applications').set(auth(token)).send({ company: 'Stripe', role: 'Frontend', status: 'Applied' });

    const byStatus = await request(app).get('/api/applications?status=Interview').set(auth(token));
    expect(byStatus.body.count).toBe(1);
    expect(byStatus.body.applications[0].company).toBe('Google');

    const bySearch = await request(app).get('/api/applications?q=front').set(auth(token));
    expect(bySearch.body.count).toBe(1);
    expect(bySearch.body.applications[0].company).toBe('Stripe');

    const badStatus = await request(app).get('/api/applications?status=Nope').set(auth(token));
    expect(badStatus.status).toBe(400);

    // regex special characters must not crash the search
    const weird = await request(app).get('/api/applications?q=(').set(auth(token));
    expect(weird.status).toBe(200);
  });

  test('returns per-status counts', async () => {
    const token = await registerAndGetToken(alice);
    await request(app).post('/api/applications').set(auth(token)).send({ ...sample, status: 'Offer' });
    await request(app).post('/api/applications').set(auth(token)).send(sample);
    const res = await request(app).get('/api/applications/stats').set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.stats).toEqual({ Applied: 1, Interview: 0, Offer: 1, Rejected: 0, total: 2 });
  });

  test('gets, updates and deletes an own application', async () => {
    const token = await registerAndGetToken(alice);
    const created = (await request(app).post('/api/applications').set(auth(token)).send(sample)).body.application;

    const got = await request(app).get(`/api/applications/${created._id}`).set(auth(token));
    expect(got.status).toBe(200);

    const updated = await request(app).put(`/api/applications/${created._id}`).set(auth(token)).send({ status: 'Offer' });
    expect(updated.status).toBe(200);
    expect(updated.body.application.status).toBe('Offer');

    const invalid = await request(app).put(`/api/applications/${created._id}`).set(auth(token)).send({ status: 'Bogus' });
    expect(invalid.status).toBe(400);

    const del = await request(app).delete(`/api/applications/${created._id}`).set(auth(token));
    expect(del.status).toBe(200);

    const gone = await request(app).get(`/api/applications/${created._id}`).set(auth(token));
    expect(gone.status).toBe(404);
  });

  test('cannot read, update or delete another user\'s application (404)', async () => {
    const tokenA = await registerAndGetToken(alice);
    const tokenB = await registerAndGetToken(bob);
    const created = (await request(app).post('/api/applications').set(auth(tokenA)).send(sample)).body.application;

    expect((await request(app).get(`/api/applications/${created._id}`).set(auth(tokenB))).status).toBe(404);
    expect((await request(app).put(`/api/applications/${created._id}`).set(auth(tokenB)).send({ status: 'Offer' })).status).toBe(404);
    expect((await request(app).delete(`/api/applications/${created._id}`).set(auth(tokenB))).status).toBe(404);

    // still intact for the owner
    const still = await request(app).get(`/api/applications/${created._id}`).set(auth(tokenA));
    expect(still.body.application.status).toBe('Applied');
  });

  test('returns 400 for a malformed id and 404 for a missing one', async () => {
    const token = await registerAndGetToken(alice);
    const bad = await request(app).get('/api/applications/123').set(auth(token));
    expect(bad.status).toBe(400);
    const missing = await request(app).get(`/api/applications/${new mongoose.Types.ObjectId()}`).set(auth(token));
    expect(missing.status).toBe(404);
  });
});

describe('General', () => {
  test('unknown routes return 404 JSON', async () => {
    const res = await request(app).get('/api/nothing-here');
    expect(res.status).toBe(404);
    expect(res.body.message).toMatch(/not found/i);
  });

  test('malformed JSON body returns 400', async () => {
    const res = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{bad json');
    expect(res.status).toBe(400);
  });
});

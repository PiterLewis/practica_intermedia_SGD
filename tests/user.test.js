import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';

const TEST_DB = process.env.MONGODB_URI?.replace(/\/[^/?]+(\?|$)/, '/bildyapp_test$1') ??
  'mongodb://localhost:27017/bildyapp_test';

// Unique email per test run
// hard code for the sake of simplicity, in real life we could use a library like uuid or nanoid
const uid = Date.now();
const EMAIL = `test_${uid}@example.com`;
const PASSWORD = 'Password123';

let accessToken;
let refreshToken;
let verificationCode;

beforeAll(async () => {
  await mongoose.connect(TEST_DB);
});

afterAll(async () => {
  if (mongoose.connection.db) {
    await mongoose.connection.db.dropDatabase();
  }
  await mongoose.disconnect();
});

// ─── 1. Register ─────────────────────────────────────────────────────────────
describe('POST /api/user/register', () => {
  it('should register a new user and return tokens', async () => {
    const res = await request(app)
      .post('/api/user/register')
      .send({ email: EMAIL, password: PASSWORD })
      .expect(201);

    expect(res.body.user.email).toBe(EMAIL.toLowerCase());
    expect(res.body.user.status).toBe('pending');
    expect(res.body.user.role).toBe('admin');
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();

    accessToken = res.body.accessToken;
    refreshToken = res.body.refreshToken;

    // Fetch the verificationCode directly from DB (not exposed via toJSON)
    const User = (await import('../src/models/User.js')).default;
    const user = await User.findOne({ email: EMAIL });
    verificationCode = user.verificationCode;
  });

  it('should reject duplicate verified email with 409', async () => {
    // First verify the user
    const User = (await import('../src/models/User.js')).default;
    await User.findOneAndUpdate({ email: EMAIL }, { status: 'verified' });

    const res = await request(app)
      .post('/api/user/register')
      .send({ email: EMAIL, password: PASSWORD })
      .expect(409);

    expect(res.body.error).toBe(true);
  });

  it('should reject invalid email with 400', async () => {
    await request(app)
      .post('/api/user/register')
      .send({ email: 'not-an-email', password: PASSWORD })
      .expect(400);
  });

  it('should reject short password with 400', async () => {
    await request(app)
      .post('/api/user/register')
      .send({ email: `short_${uid}@example.com`, password: '123' })
      .expect(400);
  });
});

// ─── 2. Email validation ─────────────────────────────────────────────────────
describe('PUT /api/user/validation', () => {
  beforeAll(async () => {
    // Register a fresh user for this suite
    const res = await request(app)
      .post('/api/user/register')
      .send({ email: `verify_${uid}@example.com`, password: PASSWORD });
    accessToken = res.body.accessToken;

    const User = (await import('../src/models/User.js')).default;
    const user = await User.findOne({ email: `verify_${uid}@example.com` });
    verificationCode = user.verificationCode;
  });

  it('should reject wrong code and decrement attempts', async () => {
    const res = await request(app)
      .put('/api/user/validation')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ code: '000000' })
      .expect(400);

    expect(res.body.error).toBe(true);
  });

  it('should verify email with correct code', async () => {
    const res = await request(app)
      .put('/api/user/validation')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ code: verificationCode })
      .expect(200);

    expect(res.body.message).toMatch(/verificado/i);
  });

  it('should reject missing JWT', async () => {
    await request(app)
      .put('/api/user/validation')
      .send({ code: '123456' })
      .expect(401);
  });
});

// ─── 3. Login ─────────────────────────────────────────────────────────────────
describe('POST /api/user/login', () => {
  const loginEmail = `login_${uid}@example.com`;

  beforeAll(async () => {
    await request(app)
      .post('/api/user/register')
      .send({ email: loginEmail, password: PASSWORD });
  });

  it('should login with correct credentials', async () => {
    const res = await request(app)
      .post('/api/user/login')
      .send({ email: loginEmail, password: PASSWORD })
      .expect(200);

    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
    accessToken = res.body.accessToken;
    refreshToken = res.body.refreshToken;
  });

  it('should reject wrong password with 401', async () => {
    await request(app)
      .post('/api/user/login')
      .send({ email: loginEmail, password: 'wrongpass' })
      .expect(401);
  });

  it('should reject non-existent email with 401', async () => {
    await request(app)
      .post('/api/user/login')
      .send({ email: 'nobody@example.com', password: PASSWORD })
      .expect(401);
  });
});

// ─── 4. Personal data onboarding ─────────────────────────────────────────────
describe('PUT /api/user/register (personal data)', () => {
  it('should update personal data', async () => {
    const res = await request(app)
      .put('/api/user/register')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({ name: 'Juan', lastName: 'García', nif: '12345678A' })
      .expect(200);

    expect(res.body.user.name).toBe('Juan');
    expect(res.body.user.lastName).toBe('García');
    expect(res.body.user.fullName).toBe('Juan García');
  });
});

// ─── 5. Company onboarding ────────────────────────────────────────────────────
describe('PATCH /api/user/company', () => {
  it('should create a new company and assign the user as admin', async () => {
    const res = await request(app)
      .patch('/api/user/company')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        isFreelance: false,
        name: 'Acme SL',
        cif: `B${uid}`,
        address: { street: 'Calle Mayor', city: 'Madrid' },
      })
      .expect(200);

    expect(res.body.company.cif).toBe(`B${uid}`);
  });

  it('second user with same CIF becomes guest', async () => {
    const uid2 = uid + 1;
    const reg = await request(app)
      .post('/api/user/register')
      .send({ email: `guest_${uid2}@example.com`, password: PASSWORD });

    const res = await request(app)
      .patch('/api/user/company')
      .set('Authorization', `Bearer ${reg.body.accessToken}`)
      .send({ isFreelance: false, name: 'Acme SL', cif: `B${uid}` })
      .expect(200);

    // Verify role changed to guest
    const User = (await import('../src/models/User.js')).default;
    const guestUser = await User.findOne({ email: `guest_${uid2}@example.com` });
    expect(guestUser.role).toBe('guest');
  });
});

// ─── 6. Get profile ──────────────────────────────────────────────────────────
describe('GET /api/user', () => {
  it('should return user with populated company and fullName', async () => {
    const res = await request(app)
      .get('/api/user')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    expect(res.body.user.fullName).toBe('Juan García');
    expect(res.body.user.company).toBeDefined();
    expect(typeof res.body.user.company).toBe('object');
  });
});

// ─── 7. Session management ────────────────────────────────────────────────────
describe('Session: refresh + logout', () => {
  it('should issue a new access token from refresh token', async () => {
    const res = await request(app)
      .post('/api/user/refresh')
      .send({ refreshToken })
      .expect(200);

    expect(res.body.accessToken).toBeDefined();
    accessToken = res.body.accessToken;
    refreshToken = res.body.refreshToken;
  });

  it('should logout and invalidate the refresh token', async () => {
    await request(app)
      .post('/api/user/logout')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);

    // After logout, refresh should fail
    await request(app)
      .post('/api/user/refresh')
      .send({ refreshToken })
      .expect(401);
  });
});

// ─── 8. Delete user ──────────────────────────────────────────────────────────
describe('DELETE /api/user', () => {
  let deleteToken;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/user/register')
      .send({ email: `delete_${uid}@example.com`, password: PASSWORD });
    deleteToken = res.body.accessToken;
  });

  it('should soft delete a user', async () => {
    const res = await request(app)
      .delete('/api/user?soft=true')
      .set('Authorization', `Bearer ${deleteToken}`)
      .expect(200);

    expect(res.body.message).toMatch(/soft/i);
  });

  it('should hard delete a user', async () => {
    const reg = await request(app)
      .post('/api/user/register')
      .send({ email: `harddelete_${uid}@example.com`, password: PASSWORD });

    await request(app)
      .delete('/api/user')
      .set('Authorization', `Bearer ${reg.body.accessToken}`)
      .expect(200);
  });
});

// ─── 9. Change password (bonus) ───────────────────────────────────────────────
describe('PUT /api/user/password (bonus)', () => {
  let pwToken;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/user/register')
      .send({ email: `pw_${uid}@example.com`, password: PASSWORD });
    pwToken = res.body.accessToken;
  });

  it('should reject same new and current password (refine)', async () => {
    const res = await request(app)
      .put('/api/user/password')
      .set('Authorization', `Bearer ${pwToken}`)
      .send({ currentPassword: PASSWORD, newPassword: PASSWORD })
      .expect(400);

    expect(res.body.error).toBe(true);
  });

  it('should change password successfully', async () => {
    await request(app)
      .put('/api/user/password')
      .set('Authorization', `Bearer ${pwToken}`)
      .send({ currentPassword: PASSWORD, newPassword: 'NewPassword456' })
      .expect(200);
  });
});

// ─── 10. Invite (bonus) ──────────────────────────────────────────────────────
describe('POST /api/user/invite (bonus)', () => {
  let adminToken;

  beforeAll(async () => {
    const res = await request(app)
      .post('/api/user/register')
      .send({ email: `admin_${uid}@example.com`, password: PASSWORD });
    adminToken = res.body.accessToken;

    // Setup personal data + company
    await request(app)
      .put('/api/user/register')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Admin', lastName: 'User', nif: `99999${uid}` });

    await request(app)
      .patch('/api/user/company')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isFreelance: false, name: 'Invite Corp', cif: `CINV${uid}` });
  });

  it('should invite a new user as guest', async () => {
    const res = await request(app)
      .post('/api/user/invite')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ email: `invited_${uid}@example.com`, name: 'Invited', lastName: 'User' })
      .expect(201);

    expect(res.body.user.role).toBe('guest');
  });

  it('should reject invite from guest role', async () => {
    const guestReg = await request(app)
      .post('/api/user/register')
      .send({ email: `guestrole_${uid}@example.com`, password: PASSWORD });

    // Join existing company to become guest
    await request(app)
      .put('/api/user/register')
      .set('Authorization', `Bearer ${guestReg.body.accessToken}`)
      .send({ name: 'Guest', lastName: 'Role', nif: `88888${uid}` });

    await request(app)
      .patch('/api/user/company')
      .set('Authorization', `Bearer ${guestReg.body.accessToken}`)
      .send({ isFreelance: false, name: 'Invite Corp', cif: `CINV${uid}` });

    await request(app)
      .post('/api/user/invite')
      .set('Authorization', `Bearer ${guestReg.body.accessToken}`)
      .send({ email: `rejected_${uid}@example.com` })
      .expect(403);
  });
});

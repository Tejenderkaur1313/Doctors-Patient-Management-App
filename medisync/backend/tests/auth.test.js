const request = require('supertest');
const { app } = require('../src/server');

describe('Auth API', () => {
  const testUser = {
    name: 'Test Patient',
    email: `testpatient_${Date.now()}@medisync.test`,
    password: 'Test@1234',
    confirmPassword: 'Test@1234',
    role: 'patient',
  };
  let token;

  describe('POST /api/auth/register', () => {
    it('should register a new patient successfully', async () => {
      const res = await request(app).post('/api/auth/register').send(testUser);
      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.token).toBeDefined();
      expect(res.body.user.role).toBe('patient');
    });

    it('should reject duplicate email', async () => {
      const res = await request(app).post('/api/auth/register').send(testUser);
      expect(res.statusCode).toBe(409);
      expect(res.body.success).toBe(false);
    });

    it('should reject weak password', async () => {
      const res = await request(app).post('/api/auth/register').send({ ...testUser, email: 'new@test.com', password: 'weak', confirmPassword: 'weak' });
      expect(res.statusCode).toBe(400);
      expect(res.body.errors.password).toBeDefined();
    });

    it('should reject mismatched passwords', async () => {
      const res = await request(app).post('/api/auth/register').send({ ...testUser, email: 'new2@test.com', confirmPassword: 'Mismatch1' });
      expect(res.statusCode).toBe(400);
      expect(res.body.errors.confirmPassword).toBeDefined();
    });

    it('should reject invalid email', async () => {
      const res = await request(app).post('/api/auth/register').send({ ...testUser, email: 'not-an-email' });
      expect(res.statusCode).toBe(400);
      expect(res.body.errors.email).toBeDefined();
    });
  });

  describe('POST /api/auth/login', () => {
    it('should login successfully with correct credentials and role', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: testUser.email, password: testUser.password, role: 'patient'
      });
      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      token = res.body.token;
    });

    it('should reject login with wrong role', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: testUser.email, password: testUser.password, role: 'doctor'
      });
      expect(res.statusCode).toBe(401);
    });

    it('should reject missing role', async () => {
      const res = await request(app).post('/api/auth/login').send({ email: testUser.email, password: testUser.password });
      expect(res.statusCode).toBe(400);
      expect(res.body.errors.role).toBeDefined();
    });

    it('should reject wrong password', async () => {
      const res = await request(app).post('/api/auth/login').send({ email: testUser.email, password: 'Wrong@9999', role: 'patient' });
      expect(res.statusCode).toBe(401);
    });
  });

  describe('GET /api/auth/me', () => {
    it('should return current user with valid token', async () => {
      const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
      expect(res.statusCode).toBe(200);
      expect(res.body.user.email).toBe(testUser.email);
    });

    it('should reject without token', async () => {
      const res = await request(app).get('/api/auth/me');
      expect(res.statusCode).toBe(401);
    });

    it('should reject invalid token', async () => {
      const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer invalidtoken123');
      expect(res.statusCode).toBe(401);
    });
  });
});

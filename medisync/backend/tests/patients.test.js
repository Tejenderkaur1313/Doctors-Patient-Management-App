const request = require('supertest');
const { app } = require('../src/server');

let token;
let doctorToken;
let testPatientId;

beforeAll(async () => {
  // Login as patient
  const r1 = await request(app).post('/api/auth/login').send({
    email: 'patient@test.com', password: 'Test@1234', role: 'patient'
  });
  token = r1.body.token;

  // Login as doctor
  const r2 = await request(app).post('/api/auth/login').send({
    email: 'doctor@test.com', password: 'Test@1234', role: 'doctor'
  });
  doctorToken = r2.body.token;
});

describe('Patients API', () => {
  describe('GET /api/patients', () => {
    it('should return patients list (authenticated)', async () => {
      const res = await request(app).get('/api/patients').set('Authorization', `Bearer ${token}`);
      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('should reject unauthenticated request', async () => {
      const res = await request(app).get('/api/patients');
      expect(res.statusCode).toBe(401);
    });

    it('should filter by blood group', async () => {
      const res = await request(app).get('/api/patients?blood_group=A+').set('Authorization', `Bearer ${token}`);
      expect(res.statusCode).toBe(200);
      res.body.data.forEach((p) => expect(p.blood_group).toBe('A+'));
    });
  });

  describe('PUT /api/patients/:id', () => {
    it('should reject invalid blood group', async () => {
      const patientsRes = await request(app).get('/api/patients').set('Authorization', `Bearer ${token}`);
      if (patientsRes.body.data.length === 0) return;
      testPatientId = patientsRes.body.data[0].id;

      const res = await request(app).put(`/api/patients/${testPatientId}`)
        .set('Authorization', `Bearer ${token}`).send({ blood_group: 'INVALID' });
      expect(res.statusCode).toBe(400);
      expect(res.body.errors.blood_group).toBeDefined();
    });

    it('should reject invalid gender', async () => {
      if (!testPatientId) return;
      const res = await request(app).put(`/api/patients/${testPatientId}`)
        .set('Authorization', `Bearer ${token}`).send({ gender: 'Robot' });
      expect(res.statusCode).toBe(400);
    });

    it('should update valid patient data', async () => {
      if (!testPatientId) return;
      const res = await request(app).put(`/api/patients/${testPatientId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ blood_group: 'O+', gender: 'Male', address: '123 Test Street' });
      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});

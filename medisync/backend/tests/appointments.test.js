const request = require('supertest');
const { app } = require('../src/server');

let token;

beforeAll(async () => {
  const res = await request(app).post('/api/auth/login').send({
    email: 'doctor@test.com', password: 'Test@1234', role: 'doctor'
  });
  token = res.body.token;
});

describe('Appointments API', () => {
  describe('GET /api/appointments', () => {
    it('should return appointments list', async () => {
      const res = await request(app).get('/api/appointments').set('Authorization', `Bearer ${token}`);
      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it('should filter by status', async () => {
      const res = await request(app).get('/api/appointments?status=pending').set('Authorization', `Bearer ${token}`);
      expect(res.statusCode).toBe(200);
      res.body.data.forEach((a) => expect(a.status).toBe('pending'));
    });
  });

  describe('POST /api/appointments', () => {
    it('should reject missing required fields', async () => {
      const res = await request(app).post('/api/appointments')
        .set('Authorization', `Bearer ${token}`)
        .send({ appointment_date: '2099-12-31' });
      expect(res.statusCode).toBe(400);
      expect(res.body.errors).toBeDefined();
      expect(res.body.errors.reason).toBeDefined();
    });

    it('should reject past appointment date', async () => {
      const res = await request(app).post('/api/appointments')
        .set('Authorization', `Bearer ${token}`)
        .send({
          patient_id: 'test', doctor_id: 'test',
          appointment_date: '2020-01-01',
          appointment_time: '09:00',
          reason: 'Test visit',
        });
      expect(res.statusCode).toBe(400);
      expect(res.body.errors.appointment_date).toBeDefined();
    });

    it('should reject short reason', async () => {
      const res = await request(app).post('/api/appointments')
        .set('Authorization', `Bearer ${token}`)
        .send({
          patient_id: 'test', doctor_id: 'test',
          appointment_date: '2099-12-31',
          appointment_time: '09:00',
          reason: 'ab',
        });
      expect(res.statusCode).toBe(400);
      expect(res.body.errors.reason).toBeDefined();
    });
  });

  describe('PUT /api/appointments/:id/status', () => {
    it('should reject invalid status', async () => {
      const res = await request(app).put('/api/appointments/does-not-exist/status')
        .set('Authorization', `Bearer ${token}`)
        .send({ status: 'invalid_status' });
      expect(res.statusCode).toBe(400);
    });
  });
});

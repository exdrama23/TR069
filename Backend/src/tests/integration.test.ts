import axios from 'axios';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import User from '../modules/user/user.model';

dotenv.config({ quiet: true });

const API = axios.create({
  baseURL: 'http://127.0.0.1:3005/api'
});

// Usuário real criado no MongoDB: a middleware valida a tokenVersion contra a
// fonte da verdade (Redis com fallback no banco), então o token precisa
// pertencer a um usuário existente com a versão correta.
const TEST_USER_ID = new mongoose.Types.ObjectId().toString();
const TEST_USER_EMAIL = 'admin@test.local';

const ACCESS_TOKEN = jwt.sign(
  {
    sub: TEST_USER_ID,
    email: TEST_USER_EMAIL,
    emailHash: 'test-email-hash',
    tokenVersion: 1,
    role: 'admin',
    roleId: 'test-role-id',
    sessionId: 'test-session-id',
  },
  process.env.JWT_SECRET as string,
  { expiresIn: '1h' }
);

describe('CPE API Integration Tests', () => {
  beforeAll(async () => {
    await mongoose.connect(process.env.MONGODB_URI as string);
    await User.deleteMany({ $or: [{ _id: TEST_USER_ID }, { email: TEST_USER_EMAIL }] });
    await User.create({
      _id: TEST_USER_ID,
      name: 'Test User',
      email: TEST_USER_EMAIL,
      accessLevelId: new mongoose.Types.ObjectId(),
      isActive: true,
      tokenVersion: 1,
      mfa: false,
    });
  });

  afterAll(async () => {
    await User.deleteMany({ $or: [{ _id: TEST_USER_ID }, { email: TEST_USER_EMAIL }] });
    await mongoose.disconnect();
  });

  it.skip('GET /cpes should return list (requires backend running)', async () => {
    try {
      const { data } = await API.get('/cpes', {
        headers: { Authorization: `Bearer ${ACCESS_TOKEN}` }
      });
      expect(data).toBeDefined();
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : String(error);
      throw new Error(`O Backend não respondeu corretamente em 127.0.0.1:3005/api/cpes. Erro: ${msg}`);
    }
  });

  it.skip('IXC stub should respond to client query', async () => {
    const { data } = await axios.post('http://127.0.0.1:3005/cliente', {
      qtype: 'cliente.cnpj_cpf',
      query: '000.000.000-00'
    });
    expect(data.records[0].nome).toBe('Cliente Teste Anonimizado');
  });

  it('GenieACS mock should respond to devices query', async () => {
    const { data } = await axios.get('http://127.0.0.1:7557/devices');
    expect(data.length).toBeGreaterThan(0);
    expect(data[0]._id).toBe('device-001');
  });
});

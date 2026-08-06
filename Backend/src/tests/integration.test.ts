import axios from 'axios';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';

dotenv.config();

const API = axios.create({
  baseURL: 'http://127.0.0.1:3001/api'
});

// Token de acesso gerado localmente com o JWT_SECRET do ambiente de teste
// (payload minimo de AuthUser - o middleware aceita pois o usuario nao existe
// no Redis, entao findTokenVersionByUserId retorna null e o token passa)
const ACCESS_TOKEN = jwt.sign(
  {
    sub: 'test-user-id',
    email: 'admin@test.local',
    emailHash: 'test-email-hash',
    tokenVersion: 0,
    role: 'admin',
    roleId: 'test-role-id',
    sessionId: 'test-session-id',
  },
  process.env.JWT_SECRET as string,
  { expiresIn: '1h' }
);

describe('CPE API Integration Tests', () => {
  it('GET /cpes should return list (requires backend running)', async () => {
    try {
      const { data } = await API.get('/cpes', {
        headers: { Authorization: `Bearer ${ACCESS_TOKEN}` }
      });
      expect(data).toBeDefined();
    } catch (error: any) {
      throw new Error(`O Backend não respondeu corretamente em 127.0.0.1:3001/api/cpes. Erro: ${error.message}`);
    }
  });

  it('IXC stub should respond to client query', async () => {
    const { data } = await axios.post('http://127.0.0.1:3002/cliente', {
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

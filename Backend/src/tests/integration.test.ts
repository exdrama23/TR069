import axios from 'axios';

const API = axios.create({
  baseURL: 'http://127.0.0.1:3001/api'
});

describe('CPE API Integration Tests', () => {
  it('GET /cpes should return list (requires backend running)', async () => {
    try {
      
      
      const { data } = await API.get('/cpes');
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

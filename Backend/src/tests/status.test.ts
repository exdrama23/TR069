import { describe, it, expect } from '@jest/globals';
import request from 'supertest';
import { createApp } from '../app';

// Endpoint público: sem login, sem mocks. Cada check degrada para
// Desconectado com timeout de 3s, então o teste nunca depende de infra.
describe('GET /api/status', () => {
  it('responde 200 sem autenticação com as 5 dependências', async () => {
    const response = await request(createApp()).get('/api/status');
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(['operational', 'degraded']).toContain(response.body.data.status);
    expect(response.body.data.checks).toHaveLength(5);
    const names = response.body.data.checks.map((c: { name: string }) => c.name);
    expect(names).toEqual(expect.arrayContaining(['MongoDB', 'Redis', 'TimescaleDB', 'GenieACS', 'IXC Soft']));
  }, 30000);
});

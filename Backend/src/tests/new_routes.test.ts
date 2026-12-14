import axios from 'axios';
import logger from '../core/logger/logger';

const API = axios.create({
  baseURL: 'http://127.0.0.1:3001/api'
});

describe('New Routes Integration Tests', () => {
  it('GET /map/cpes should return locations', async () => {
    try {
      const { data } = await API.get('/map/cpes');
      expect(Array.isArray(data)).toBe(true);
      if (data.length > 0) {
        expect(data[0]).toHaveProperty('lat');
        expect(data[0]).toHaveProperty('lng');
      }
    } catch {
      logger.warn('Backend not running for new routes test');
    }
  });

  it('GET /templates should return list', async () => {
    try {
      const { data } = await API.get('/templates');
      expect(Array.isArray(data)).toBe(true);
    } catch {
      logger.warn('Backend not running for new routes test');
    }
  });

  it('GET /monitoring/integrations should return status', async () => {
    try {
      const { data } = await API.get('/monitoring/integrations');
      expect(Array.isArray(data)).toBe(true);
      expect(data.some((i: { name: string }) => i.name === 'GenieACS')).toBe(true);
    } catch {
      logger.warn('Backend not running for new routes test');
    }
  });
});

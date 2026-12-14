import axios from 'axios';
import logger from '../core/logger/logger';

async function testSync() {
  const token = process.env.TEST_SYNC_TOKEN ?? '';
  try {
    const response = await axios.post('http://127.0.0.1:3001/api/cpes/device-005/sync', {}, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    logger.info({ data: response.data }, 'Sync response');
  } catch (error: unknown) {
    if (axios.isAxiosError(error)) {
      logger.error({ status: error.response?.status, data: error.response?.data }, 'Sync request error');
      return;
    }
    logger.error({ error }, 'Unexpected sync error');
  }
}

testSync();

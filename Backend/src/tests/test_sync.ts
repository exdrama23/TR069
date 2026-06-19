/* eslint-disable no-console */
import axios from 'axios';

async function testSync() {
  const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6InRlc3QtdXNlciIsImVtYWlsIjoiYWRtaW5AdHIwNjkuY29tIiwiaWF0IjoxNzc5OTA4OTE0fQ.hAb9Nf3kpSl53AP2oh6228ZvIf1VBWcZ5QD46Ry34Hk';
  try {
    const response = await axios.post('http://127.0.0.1:3001/api/cpes/device-005/sync', {}, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    console.log('Response:', response.data);
  } catch (error: any) {
    console.error('Error Status:', error.response?.status);
    console.error('Error Data:', error.response?.data);
  }
}

testSync();

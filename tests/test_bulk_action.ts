import axios from 'axios';

const API_URL = 'http://localhost:3001/api';

async function testBulkAction() {
  console.log('🚀 Iniciando teste de Ação em Massa...');

  try {
    // 1. Criar uma ação em massa
    const createRes = await axios.post(`${API_URL}/bulk-actions`, {
      name: 'Reboot Geral - Setor Norte',
      description: 'Reinicialização preventiva para manutenção',
      type: 'Set',
      devicesCount: 2,
      start: '2026-05-10T09:00:00Z',
      end: '2026-05-10T10:00:00Z',
      payload: '{"name": "reboot"}',
      deviceIds: ['device-001', 'device-002']
    });

    console.log('✅ Ação criada com sucesso:', createRes.data.name);

    // 2. Listar ações para confirmar persistência
    const listRes = await axios.get(`${API_URL}/bulk-actions`);
    const found = listRes.data.find((a: any) => a.name === 'Reboot Geral - Setor Norte');

    if (found) {
      console.log('✅ Ação persistida no banco de dados!');
    } else {
      console.error('❌ Falha na persistência da ação.');
    }

    // 3. Verificar log de auditoria
    const auditRes = await axios.get(`${API_URL}/audit`);
    const lastLog = auditRes.data[0];
    if (lastLog && lastLog.action === 'Create Bulk Action') {
      console.log('✅ Log de auditoria gerado corretamente!');
    }

  } catch (error: any) {
    console.error('❌ Erro no teste:', error.response?.data || error.message);
  }
}

testBulkAction();

const express = require('express');
const app = express();

app.use(express.json());

// Simula resposta real do IXC para cliente_contrato
app.post('/cliente_contrato', (req, res) => {
  const { query, qtype } = req.body;
  
  // Simula busca por ID
  if (qtype === 'cliente_contrato.id') {
    return res.json({
      records: [
        {
          id: query,
          numero: `CONTRATO-${query}`,
          data_vigencia: new Date().toISOString(),
          status: 'Ativo',
          valor: 150.00,
          cliente_id: '12345'
        }
      ],
      page: 1,
      total: 1
    });
  }
  
  res.json({ records: [], page: 1, total: 0 });
});

// Simula busca de cliente por CPF
app.post('/cliente', (req, res) => {
  const { query, qtype } = req.body;
  
  if (qtype === 'cliente.cnpj_cpf') {
    return res.json({
      records: [
        {
          id: '12345',
          nome: 'Cliente Teste Anonimizado',
          cnpj_cpf: query,
          email: 'cliente@test.local',
          status: 'Ativo'
        }
      ],
      page: 1,
      total: 1
    });
  }
  
  res.json({ records: [], page: 1, total: 0 });
});

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'ixc-stub' });
});

app.listen(3002, () => {
  console.log('🔌 IXC Stub rodando em http://localhost:3002');
});

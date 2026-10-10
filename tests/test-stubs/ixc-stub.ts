import express, { Request, Response } from 'express';
const app = express();

app.use(express.json());


const FAKE_ROUTERS = Array.from({ length: 8 }, (_, i) => ({
  id: String(1000 + i),
  numero: `CONTRATO-${1000 + i}`,
  status: i % 4 === 3 ? 'Bloqueado' : 'Ativo',
  cliente_id: String(2000 + i),
  login: `cliente${1000 + i}@provedor`,
  serial_onu: `ONU${String(1000 + i).padStart(8, '0')}`,
  onu_mac: `AA:BB:CC:${String(i).padStart(2, '0')}:11:22`,
  data_vigencia: new Date().toISOString(),
  valor: 150.00,
}));

app.post('/cliente_contrato', (req: Request, res: Response) => {
  const { query, qtype, page, rp } = req.body;

  // Listagem paginada (query vazia): devolve fatias de FAKE_ROUTERS.
  if (qtype === 'cliente_contrato.id' && !query) {
    const pageNum = Math.max(1, parseInt(page) || 1);
    const perPage = Math.max(1, parseInt(rp) || FAKE_ROUTERS.length);
    const start = (pageNum - 1) * perPage;
    return res.json({
      records: FAKE_ROUTERS.slice(start, start + perPage),
      page: pageNum,
      total: FAKE_ROUTERS.length,
    });
  }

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


app.post('/cliente', (req: Request, res: Response) => {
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

app.get('/health', (req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'ixc-stub' });
});

app.listen(3002, () => {
  console.log(' IXC Stub rodando em http://localhost:3002');
});

import axios from 'axios';
import dotenv from 'dotenv';

dotenv.config();

const ixc = axios.create({
  baseURL: process.env.IXC_URL || '',
  headers: {
    'Authorization': `Basic ${Buffer.from(process.env.IXC_TOKEN || '').toString('base64')}`,
    'Content-Type': 'application/json',
    'ixcsoft': 'listar'
  }
});

class IxcService {
  static async getContract(id: string) {
    try {
      const response = await ixc.post('/cliente_contrato', {
        qtype: 'cliente_contrato.id',
        query: id,
        oper: '=',
        page: '1',
        rp: '1',
        sortname: 'cliente_contrato.id',
        sortorder: 'desc'
      });
      return response.data;
    } catch (error) {
      console.error('IXC Error [getContract]:', error);
      throw error;
    }
  }

  static async getClientByCpf(cpf: string) {
    try {
      const response = await ixc.post('/cliente', {
        qtype: 'cliente.cnpj_cpf',
        query: cpf,
        oper: '=',
        page: '1',
        rp: '1'
      });
      return response.data;
    } catch (error) {
      console.error('IXC Error [getClientByCpf]:', error);
      throw error;
    }
  }
}

export default IxcService;

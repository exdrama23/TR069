import axios from 'axios';
import { env } from '../config/env';
import logger from './logger';

const ixc = axios.create({
  baseURL: env.IXC_URL,
  headers: {
    'Authorization': `Basic ${Buffer.from(env.IXC_TOKEN).toString('base64')}`,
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
      logger.error({ error, contractId: id }, 'IXC Error [getContract]');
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
      logger.error({ error, cpf }, 'IXC Error [getClientByCpf]');
      throw error;
    }
  }
}

export default IxcService;

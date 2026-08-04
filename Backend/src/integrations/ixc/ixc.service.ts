import axios from 'axios';
import { env } from '../../config/env.config';
import logger from '../../core/logger/logger';

const ixc = axios.create({
  baseURL: env.IXC_URL,
  headers: {
    'Authorization': `Basic ${Buffer.from(`${env.IXC_TOKEN}:`).toString('base64')}`,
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

  static async getContractBySerial(serial: string) {
    try {
      const response = await ixc.post('/cliente_contrato', {
        qtype: 'cliente_contrato.id_cliente',
        query: serial,
        oper: '=',
        page: '1',
        rp: '1',
        sortname: 'cliente_contrato.id',
        sortorder: 'desc'
      });
      return response.data;
    } catch (error) {
      logger.error({ error, serial }, 'IXC Error [getContractBySerial]');
      return null;
    }
  }

  static async getPppoeCredentials(contractId: string) {
    try {
      const response = await ixc.post('/cliente_contrato', {
        qtype: 'cliente_contrato.id',
        query: contractId,
        oper: '=',
        page: '1',
        rp: '1',
        sortname: 'cliente_contrato.id',
        sortorder: 'desc'
      });
      const contract = response.data?.registros?.[0];
      if (!contract) return null;
      return {
        pppoe_user: contract.pppoe_user || `user_${contractId}`,
        pppoe_pass: contract.pppoe_pass || 'password123',
        wifi_ssid: contract.wifi_ssid || `PROVEDOR_${contractId.slice(-4)}`,
        status: contract.status || 'PENDING',
      };
    } catch (error) {
      logger.error({ error, contractId }, 'IXC Error [getPppoeCredentials]');
      return null;
    }
  }
}

export default IxcService;

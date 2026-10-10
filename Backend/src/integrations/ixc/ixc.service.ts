import axios from "axios";
import { env } from "../../config/env.config";
import logger from "../../core/logger/logger";

const ixc = axios.create({
    baseURL: env.IXC_URL,
    headers: {
        Authorization: `Basic ${Buffer.from(`${env.IXC_TOKEN}:`).toString("base64")}`,
        "Content-Type": "application/json",
        ixcsoft: "listar",
    },
});

export type IxcRecord = Record<string, unknown>;

export interface IxcListParams {
    endpoint: string;
    qtype: string;
    query?: string;
    oper?: string;
    /** Registros por página (rp do IXC). */
    pageSize?: number;
    /** Trava de segurança contra loop infinito. */
    maxPages?: number;
    sortname?: string;
    sortorder?: "asc" | "desc";
}

class IxcService {
    /**
     * Lista TODOS os registros de um endpoint com paginação automática.
     * O IXC "listar" é sempre POST com {qtype, query, oper, page, rp} —
     * este método percorre as páginas até esgotar `total`.
     */
    static async listAll(params: IxcListParams): Promise<IxcRecord[]> {
        const {
            endpoint,
            qtype,
            query = "",
            oper = "=",
            pageSize = 500,
            maxPages = 100,
            sortname,
            sortorder = "asc",
        } = params;

        const all: IxcRecord[] = [];
        let page = 1;

        for (;;) {
            const response = await ixc.post(endpoint, {
                qtype,
                query,
                oper,
                page: String(page),
                rp: String(pageSize),
                ...(sortname ? { sortname, sortorder } : {}),
            });

            const data = response.data;
            const records: IxcRecord[] = data?.registros ?? data?.records ?? [];
            all.push(...records);

            const total = Number(data?.total ?? 0);
            logger.debug({ endpoint, qtype, page, fetched: all.length, total }, "IXC list page");

            if (records.length === 0 || all.length >= total || page >= maxPages) break;
            page++;
        }

        return all;
    }

    /**
     * Lista todos os roteadores/contratos com equipamento.
     * Endpoint/qtype padrão: `cliente_contrato` — ajuste conforme o modelo
     * do seu IXC (é lá que costuma ficar serial ONU/MAC do roteador).
     */
    static async listRouters(): Promise<IxcRecord[]> {
        try {
            return await this.listAll({
                endpoint: "/cliente_contrato",
                qtype: "cliente_contrato.id",
                sortname: "cliente_contrato.id",
                sortorder: "asc",
            });
        } catch (error) {
            logger.error({ error }, "IXC Error [listRouters]");
            throw error;
        }
    }

    static async getContract(id: string) {
        try {
            const response = await ixc.post("/cliente_contrato", {
                qtype: "cliente_contrato.id",
                query: id,
                oper: "=",
                page: "1",
                rp: "1",
                sortname: "cliente_contrato.id",
                sortorder: "desc",
            });
            return response.data;
        } catch (error) {
            logger.error({ error, contractId: id }, "IXC Error [getContract]");
            throw error;
        }
    }

    static async getClientByCpf(cpf: string) {
        try {
            const response = await ixc.post("/cliente", {
                qtype: "cliente.cnpj_cpf",
                query: cpf,
                oper: "=",
                page: "1",
                rp: "1",
            });
            return response.data;
        } catch (error) {
            logger.error({ error, cpf }, "IXC Error [getClientByCpf]");
            throw error;
        }
    }

    static async getContractBySerial(serial: string) {
        try {
            const response = await ixc.post("/cliente_contrato", {
                qtype: "cliente_contrato.id_cliente",
                query: serial,
                oper: "=",
                page: "1",
                rp: "1",
                sortname: "cliente_contrato.id",
                sortorder: "desc",
            });
            return response.data;
        } catch (error) {
            logger.error({ error, serial }, "IXC Error [getContractBySerial]");
            return null;
        }
    }

    static async getPppoeCredentials(contractId: string) {
        try {
            const response = await ixc.post("/cliente_contrato", {
                qtype: "cliente_contrato.id",
                query: contractId,
                oper: "=",
                page: "1",
                rp: "1",
                sortname: "cliente_contrato.id",
                sortorder: "desc",
            });
            const contract = response.data?.registros?.[0];
            if (!contract) return null;
            return {
                pppoe_user: contract.pppoe_user || `user_${contractId}`,
                pppoe_pass: contract.pppoe_pass || "password123",
                wifi_ssid: contract.wifi_ssid || `PROVEDOR_${contractId.slice(-4)}`,
                status: contract.status || "PENDING",
            };
        } catch (error) {
            logger.error({ error, contractId }, "IXC Error [getPppoeCredentials]");
            return null;
        }
    }
}

export default IxcService;

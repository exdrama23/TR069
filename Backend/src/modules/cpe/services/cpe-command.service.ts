import { inject, injectable } from "tsyringe";
import { CpeRepository } from "../cpe.repository";
import { CpeGenieAdapter } from "../adapters/cpe-genie.adapter";
import { CpeCache } from "../../../infra/cache/cpe-cache";
import { eventBus, createDomainEvent } from "../../../core/events/event-bus";
import { DomainEventTypes } from "../../../core/events/domain-events";
import type { CpeCreatedPayload, CpeDeletedPayload, CpeUpdatedPayload } from "../../../core/events/domain-events";
import logger from "../../../core/logger/logger";
import { ValidationError } from "../../../core/utils/errorClasses";
import mongoose from "mongoose";
import type { ICpeModel } from "../models/cpe.model";
import type { RegisteredDevice } from "../../../integrations/genieacs/genie-nbi.adapter";

export interface CreateCpeParams {
    serialNumber: string;
    modelName: string;
    ipAddress?: string;
    pppoeUser?: string;
    userEmail: string;
}

export interface CreateCpeResult {
    id: string;
    serialNumber: string;
    modelName: string;
    ipAddress?: string;
    pppoeUser?: string;
    status: string;
    genieAcsId: string | null;
    createdAt?: Date;
}

@injectable()
export class CpeCommandService {
    constructor(
        @inject(CpeRepository) private readonly cpeRepo: CpeRepository,
        @inject(CpeGenieAdapter) private readonly genieAdapter: CpeGenieAdapter,
        @inject(CpeCache) private readonly cache: CpeCache,
    ) {}

    async create(params: CreateCpeParams): Promise<CreateCpeResult> {
        const { serialNumber, modelName, ipAddress, pppoeUser, userEmail } = params;

        if (!serialNumber || !modelName) {
            throw new ValidationError("serialNumber e modelName são obrigatórios");
        }

        const newDevice: RegisteredDevice = await this.genieAdapter.registerDevice({
            serialNumber,
            modelName,
            ipAddress,
            pppoeUser,
        });

        await eventBus.publish(
            createDomainEvent<CpeCreatedPayload>(
                DomainEventTypes.CpeCreated,
                newDevice._id?.toString() || serialNumber,
                {
                    serialNumber: newDevice.serialNumber,
                    modelName,
                    ipAddress,
                    userEmail: userEmail || "unknown",
                    cpeId: newDevice._id?.toString() || serialNumber,
                    genieAcsId: newDevice.genieAcsId || null,
                },
            ),
        );

        // Invalida cache de list (create afeta listagem)
        try {
            await this.cache.invalidateListCache();
        } catch (err) {
            logger.warn({ err }, "[CpeCommandService] invalidateListCache after create failed");
        }

        return {
            id: newDevice._id?.toString() || serialNumber,
            serialNumber: newDevice.serialNumber,
            modelName: newDevice.modelName,
            ipAddress: newDevice.ipAddress,
            pppoeUser: newDevice.pppoeUser,
            status: newDevice.status,
            genieAcsId: newDevice.genieAcsId || null,
            createdAt: newDevice.createdAt,
        };
    }

    async update(id: string, updates: Record<string, any>, userEmail: string): Promise<{ mongoUpdated: boolean }> {
        const updated = await this.cpeRepo.updateOne(
            {
                $or: [...(mongoose.isValidObjectId(id) ? [{ _id: id }] : []), { serialNumber: id }, { genieAcsId: id }],
            },
            { $set: updates },
        );

        await eventBus.publish(
            createDomainEvent<CpeUpdatedPayload>(DomainEventTypes.CpeUpdated, id, {
                deviceId: id,
                updates,
                userEmail: userEmail || "unknown",
            }),
        );

        // Invalida cache list + byId
        try {
            await this.cache.invalidateListCache();
            await this.cache.invalidateById(id);
        } catch (err) {
            logger.warn({ err, id }, "[CpeCommandService] invalidate cache after update failed");
        }

        return { mongoUpdated: !!updated };
    }

    async delete(id: string, userEmail: string): Promise<{ mongoDeleted: boolean; genieAcsDeleted: boolean }> {
        // GenieACS usa genieAcsId ou serialNumber, nunca _id do Mongo
        const cpe: ICpeModel | null = await this.cpeRepo.findOne({
            $or: [{ _id: id }, { serialNumber: id }, { genieAcsId: id }],
        });

        let genieAcsDeleted = false;
        if (cpe) {
            const acsDeviceId: string = cpe.genieAcsId || cpe.serialNumber;
            try {
                await this.genieAdapter.deleteDevice(acsDeviceId);
                genieAcsDeleted = true;
            } catch (err) {
                logger.warn(
                    { deviceId: id, acsDeviceId, error: err },
                    "GenieACS delete failed, continuing with MongoDB deletion",
                );
            }
        }

        const mongoResult: ICpeModel | null = await this.cpeRepo.deleteOne({
            $or: [{ _id: id }, { serialNumber: id }, { genieAcsId: id }],
        });

        await eventBus.publish(
            createDomainEvent<CpeDeletedPayload>(DomainEventTypes.CpeDeleted, id, {
                deviceId: id,
                serialNumber: mongoResult?.serialNumber || cpe?.serialNumber || "N/A",
                genieAcsDeleted,
                mongoDeleted: !!mongoResult,
                userEmail: userEmail || "admin",
            }),
        );

        // Invalida cache list + byId
        try {
            await this.cache.invalidateListCache();
            await this.cache.invalidateById(id);
        } catch (err) {
            logger.warn({ err, id }, "[CpeCommandService] invalidate cache after delete failed");
        }

        return { mongoDeleted: !!mongoResult, genieAcsDeleted };
    }
}

export default CpeCommandService;

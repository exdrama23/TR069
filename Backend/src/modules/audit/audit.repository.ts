import { injectable } from "tsyringe";
import { BaseRepository } from "../../core/di/base.repository";
import { IAuditLog } from "./audit.model";
import AuditLog from "./audit.model";

@injectable()
export class AuditRepository extends BaseRepository<IAuditLog> {
    constructor() {
        super(AuditLog);
    }

    async findByDevice(deviceId: string): Promise<IAuditLog[]> {
        return this.find({
            $or: [{ deviceId }, { serialNumber: deviceId }],
        });
    }
}

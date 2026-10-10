import { injectable } from "tsyringe";
import { BaseRepository } from "../../core/di/base.repository";
import { ICpeBackup } from "./backup.model";
import CpeBackup from "./backup.model";

@injectable()
export class BackupRepository extends BaseRepository<ICpeBackup> {
    constructor() {
        super(CpeBackup);
    }

    async findByDevice(deviceId: string): Promise<ICpeBackup[]> {
        return this.find({ deviceId });
    }
}

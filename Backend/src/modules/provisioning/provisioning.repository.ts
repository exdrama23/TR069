import { injectable } from "tsyringe";
import { BaseRepository } from "../../core/di/base.repository";
import { IProvisioningPreset } from "./provisioning.model";
import ProvisioningPreset from "./provisioning.model";

@injectable()
export class ProvisioningRepository extends BaseRepository<IProvisioningPreset> {
    constructor() {
        super(ProvisioningPreset);
    }

    async findEnabled(): Promise<IProvisioningPreset[]> {
        return this.find({ enabled: true });
    }
}

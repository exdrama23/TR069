import { injectable } from "tsyringe";
import { BaseRepository } from "../../core/di/base.repository";
import { IFirmware } from "./firmware.model";
import Firmware from "./firmware.model";

@injectable()
export class FirmwareRepository extends BaseRepository<IFirmware> {
    constructor() {
        super(Firmware);
    }

    async findByVendor(vendor: string): Promise<IFirmware[]> {
        return this.find({ vendor });
    }

    async findByProductClass(productClass: string): Promise<IFirmware[]> {
        return this.find({ productClass });
    }
}

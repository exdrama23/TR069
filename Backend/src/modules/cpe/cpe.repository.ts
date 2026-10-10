import { injectable } from "tsyringe";
import { BaseRepository } from "../../core/di/base.repository";
import { ICpeModel } from "./models/cpe.model";
import Cpe from "./models/cpe.model";

@injectable()
export class CpeRepository extends BaseRepository<ICpeModel> {
    constructor() {
        super(Cpe);
    }

    async findBySerialNumber(serialNumber: string): Promise<ICpeModel | null> {
        return this.findOne({ serialNumber });
    }

    async findByGenieAcsId(genieAcsId: string): Promise<ICpeModel | null> {
        return this.findOne({ genieAcsId });
    }

    async findPending(): Promise<ICpeModel[]> {
        return this.find({ status: "Pending" });
    }
}

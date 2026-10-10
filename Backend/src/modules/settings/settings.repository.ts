import { injectable } from "tsyringe";
import { BaseRepository } from "../../core/di/base.repository";
import { ISettings } from "./settings.model";
import Settings from "./settings.model";

@injectable()
export class SettingsRepository extends BaseRepository<ISettings> {
    constructor() {
        super(Settings);
    }

    async findSingleton(): Promise<ISettings | null> {
        return this.findOne({});
    }
}

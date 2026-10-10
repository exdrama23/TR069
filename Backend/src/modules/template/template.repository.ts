import { injectable } from "tsyringe";
import { BaseRepository } from "../../core/di/base.repository";
import { ICpeTemplate } from "./template.model";
import CpeTemplate from "./template.model";

@injectable()
export class TemplateRepository extends BaseRepository<ICpeTemplate> {
    constructor() {
        super(CpeTemplate);
    }
}

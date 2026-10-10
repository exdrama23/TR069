import { injectable } from "tsyringe";
import { BaseRepository } from "../../core/di/base.repository";
import { IServiceDefinition } from "./models/service-definition.model";
import ServiceDefinition from "./models/service-definition.model";

@injectable()
export class ServiceDefinitionRepository extends BaseRepository<IServiceDefinition> {
    constructor() {
        super(ServiceDefinition);
    }
}

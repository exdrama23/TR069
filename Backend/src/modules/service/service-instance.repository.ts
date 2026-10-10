import { injectable } from "tsyringe";
import { BaseRepository } from "../../core/di/base.repository";
import { IServiceInstance } from "./models/service-instance.model";
import ServiceInstance from "./models/service-instance.model";

@injectable()
export class ServiceInstanceRepository extends BaseRepository<IServiceInstance> {
    constructor() {
        super(ServiceInstance);
    }

    async findByDevice(deviceId: string): Promise<IServiceInstance[]> {
        return this.find({ deviceId });
    }

    async findByStatus(status: string): Promise<IServiceInstance[]> {
        return this.find({ status });
    }
}

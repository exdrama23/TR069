import { injectable } from "tsyringe";
import { BaseRepository } from "../../core/di/base.repository";
import { ICredential } from "./credential.model";
import Credential from "./credential.model";

@injectable()
export class CredentialRepository extends BaseRepository<ICredential> {
    constructor() {
        super(Credential);
    }

    async findByType(type: string): Promise<ICredential[]> {
        return this.find({ type });
    }
}

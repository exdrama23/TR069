import { injectable } from "tsyringe";
import { BaseRepository } from "../../core/di/base.repository";
import { IProfile } from "./profile.model";
import Profile from "./profile.model";

@injectable()
export class ProfileRepository extends BaseRepository<IProfile> {
    constructor() {
        super(Profile);
    }
}

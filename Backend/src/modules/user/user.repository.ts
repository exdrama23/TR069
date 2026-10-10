import { injectable } from "tsyringe";
import { BaseRepository } from "../../core/di/base.repository";
import { IUser } from "./user.model";
import User from "./user.model";

@injectable()
export class UserRepository extends BaseRepository<IUser> {
    constructor() {
        super(User);
    }

    async findByEmail(email: string): Promise<IUser | null> {
        return this.findOne({ email });
    }
}

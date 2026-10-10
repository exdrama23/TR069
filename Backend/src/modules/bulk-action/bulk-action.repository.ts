import { injectable } from "tsyringe";
import { BaseRepository } from "../../core/di/base.repository";
import { IBulkAction } from "./bulk-action.model";
import BulkAction from "./bulk-action.model";

@injectable()
export class BulkActionRepository extends BaseRepository<IBulkAction> {
    constructor() {
        super(BulkAction);
    }
}

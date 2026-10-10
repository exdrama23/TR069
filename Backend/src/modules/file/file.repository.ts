import { injectable } from "tsyringe";
import { BaseRepository } from "../../core/di/base.repository";
import { IFileMetadata } from "./file.model";
import FileMetadata from "./file.model";

@injectable()
export class FileRepository extends BaseRepository<IFileMetadata> {
    constructor() {
        super(FileMetadata);
    }
}

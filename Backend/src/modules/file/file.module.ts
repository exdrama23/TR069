import { container } from "../../core/di/container";
import { FileController } from "./file.controller";
import { FileService } from "./file.service";
import { FileRepository } from "./file.repository";
import { fileRoutes } from "./file.routes";
export { FileController, FileService, FileRepository, fileRoutes };
export function registerFileModule(): void {
    container.registerSingleton(FileRepository);
}

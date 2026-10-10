import { injectable } from "tsyringe";
import { BaseRepository } from "../../core/di/base.repository";
import { IMessageTemplate } from "./message-template.model";
import MessageTemplate from "./message-template.model";

@injectable()
export class MessageTemplateRepository extends BaseRepository<IMessageTemplate> {
    constructor() {
        super(MessageTemplate);
    }
}

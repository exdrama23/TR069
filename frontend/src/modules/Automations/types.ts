import { MessageType, TemplateLanguage } from "../../types/messageTemplates.types";

export type ViewState = 'list' | 'new' | 'edit' | 'view' | 'presets' | 'edit-preset';

export interface AutomationTemplate {
  _id: string;
  name: string;
  type: MessageType;
  payload: string;
  protocol: string;
  isDefault: boolean;
  createdAt: string;
  language?: TemplateLanguage;
}

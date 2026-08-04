import { MessageType, TemplateLanguage } from "../message-template/types";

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

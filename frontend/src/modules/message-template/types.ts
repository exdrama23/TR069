export type MessageProtocol = 'USP' | 'CWMP';

export type TemplateLanguage = 'javascript' | 'json' | 'xml';

export type MessageType = 
  | 'Set' | 'Delete' | 'Add' | 'Operate' | 'Get' | 'Get Supported DM' | 'Get Instances' // USP
  | 'SetParameterValues' | 'DeleteObject' | 'AddObject' | 'Reboot' | 'GetParameterValues' | 'GetParameterNames' | 'GetParameterAttributes'; // CWMP

export interface MessageTemplate {
  id: string;
  name: string;
  type: MessageType;
  protocol: MessageProtocol;
  description?: string;
  payload: string;
  isDefault: boolean;
  language?: TemplateLanguage;
}

export interface TemplateConfig {
  activeTemplateIds: Record<MessageType, string>;
  customTemplates: MessageTemplate[];
}

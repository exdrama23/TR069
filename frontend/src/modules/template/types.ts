export interface ICpeTemplate {
  _id: string;
  name: string;
  targetVendor?: string;
  targetModel?: string;
  parameters: Record<string, unknown>;
  requiredVariables: string[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

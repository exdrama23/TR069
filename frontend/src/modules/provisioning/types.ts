export interface IProvisioningPreset {
  _id: string;
  name: string;
  conditions: {
    productClass?: string;
    hardwareVersion?: string;
    softwareVersion?: string;
    manufacturer?: string;
    [key: string]: string | undefined;
  };
  configTemplateId: string;
  priority: number;
  enabled: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

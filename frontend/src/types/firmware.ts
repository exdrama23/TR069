export interface Firmware {
  _id: string;
  fileName: string;
  vendor: string;
  productClass: string;
  hardwareVersion: string;
  softwareVersion: string;
  fileUrl: string;
  fileSize: number;
  md5Checksum: string;
  uploadedBy: string;
  createdAt: string;
}

export interface FirmwareUploadData {
  vendor: string;
  productClass: string;
  hardwareVersion: string;
  softwareVersion: string;
  md5Checksum: string;
  file: File;
}

export interface BulkUpdateData {
  firmwareId: string;
  deviceIds: string[];
}

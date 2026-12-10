import { MouseDriver } from '../drivers/driver';
import { MouseModel } from '../drivers/model';

export interface CollectionInfo {
  usagePage: number;
  usage: number;
  inputReports: number[];
  outputReports: number[];
  featureReports: number[];
}

export interface DeviceInfo {
  id: string;
  device: HIDDevice;
  name: string;
  vendorId: number;
  productId: number;
  opened: boolean;
  collections: CollectionInfo[];
  model: MouseModel;
  driver: MouseDriver;
}

/** Um mouse físico. Pode aparecer como várias interfaces HID. */
export interface ConnectedMouse {
  id: string;
  model: MouseModel;
  driver: MouseDriver;
  interfaces: DeviceInfo[];
}

import { Connection } from '../core/drivers/model';
import { IconName } from './icon';

export const CONNECTION_ICON: Record<Connection, IconName> = {
  bluetooth: 'bluetooth',
  dongle: 'dongle',
  usb: 'usb',
};

export const CONNECTION_LABEL: Record<Connection, string> = {
  bluetooth: 'Bluetooth',
  dongle: 'Dongle 2.4G',
  usb: 'Cabo USB',
};

import { MouseModel } from '../model';

export const LOGITECH_VENDOR_ID = 0x046d;

export const LOGITECH_MODELS: readonly MouseModel[] = [
  {
    id: 'logitech-mx-master-3s-bt',
    brand: 'Logitech',
    name: 'MX Master 3S',
    vendorId: LOGITECH_VENDOR_ID,
    productId: 0xb034,
    connection: 'bluetooth',
    support: 'known',
    imageDepot: 'mx_master_3s',
    specs: { dpi: { min: 200, max: 8000, step: 50 } },
    capabilities: [
      'dpi',
      'buttonRemap',
      'gestures',
      'wheelMode',
      'wheelSpeed',
      'wheelInvert',
      'thumbWheel',
      'battery',
      'easySwitch',
    ],
    note: 'HID++ 4.5 por Bluetooth. Leituras confirmadas com o mouse real.',
  },
];

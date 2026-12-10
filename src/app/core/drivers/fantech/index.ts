import { catalogDriver } from '../catalog-driver';

/** Reconhecido, mas sem canal de configuração por Bluetooth: sem connect(). */
export const fantechDriver = catalogDriver('fantech', 'Fantech', [
  {
    id: 'fantech-w195r-bt',
    brand: 'Fantech',
    name: 'W195R',
    vendorId: 0x32c2,
    productId: 0x6621,
    connection: 'bluetooth',
    support: 'browser-blocked',
    capabilities: [],
    note: 'Por Bluetooth só expõe mouse e mídia. O dongle ainda não foi testado.',
  },
]);

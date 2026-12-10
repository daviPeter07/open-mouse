import { catalogDriver } from '../catalog-driver';

/** Reconhecido, mas o protocolo ainda é desconhecido: sem connect(). */
export const attackSharkDriver = catalogDriver('attack-shark', 'Attack Shark', [
  {
    id: 'attack-shark-x11-dongle',
    brand: 'Attack Shark',
    name: 'X11',
    vendorId: 0x1d57,
    productId: 0xfa60,
    connection: 'dongle',
    support: 'needs-research',
    capabilities: [],
    note: 'Abre pelo navegador; falta capturar o tráfego do software oficial no Windows.',
  },
]);

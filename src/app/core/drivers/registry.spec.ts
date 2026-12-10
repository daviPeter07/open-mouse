import { BROWSER_FILTERS, identify } from './registry';

const device = (vendorId: number, productId: number) =>
  ({ vendorId, productId, collections: [] }) as unknown as HIDDevice;

describe('registro de drivers', () => {
  it('reconhece cada mouse pelo driver da marca', () => {
    expect(identify(device(0x046d, 0xb034))?.driver.id).toBe('logitech');
    expect(identify(device(0x1d57, 0xfa60))?.driver.id).toBe('attack-shark');
    expect(identify(device(0x32c2, 0x6621))?.driver.id).toBe('fantech');
  });

  it('ignora o teclado e qualquer dispositivo desconhecido', () => {
    expect(identify(device(0x258a, 0x002a))).toBeNull();
  });

  it('só Logitech sabe se conectar por enquanto', () => {
    expect(identify(device(0x046d, 0xb034))?.driver.connect).toBeDefined();
    expect(identify(device(0x1d57, 0xfa60))?.driver.connect).toBeUndefined();
  });

  it('o seletor do navegador recebe um filtro por modelo', () => {
    expect(BROWSER_FILTERS).toHaveLength(3);
  });
});

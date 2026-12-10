import { parseButtonLayout } from './device-images';

describe('parseButtonLayout', () => {
  it('lê o código do botão no fim do slotId e a posição em porcentagem', () => {
    const layout = parseButtonLayout({
      images: [
        { key: 'device_image', origin: { width: 636, height: 1024 } },
        {
          key: 'device_buttons_image',
          origin: { width: 636, height: 1024 },
          assignments: [
            { slotId: 'mx-master-3s-2b034_c82', marker: { x: 71, y: 15 } },
            { slotId: 'mx-master-3s-2b034_thumb_wheel_adapter', marker: { x: 55, y: 51.5 } },
            { slotId: 'mx-master-3s-2b034_c195', marker: { x: 8, y: 58 } },
          ],
        },
      ],
    });
    expect(layout?.aspect).toBeCloseTo(636 / 1024);
    expect(layout?.markers).toEqual([
      { buttonId: 0x52, x: 71, y: 15 },
      { buttonId: 0xc3, x: 8, y: 58 },
    ]);
  });

  it('sem imagem de botões, não há layout', () => {
    expect(parseButtonLayout({ images: [] })).toBeNull();
  });
});

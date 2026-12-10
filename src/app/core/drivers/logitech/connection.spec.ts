import { MouseModel } from '../model';
import { LOGITECH_MODELS } from './catalog';
import { LogitechConnection } from './connection';
import { Feature } from './features';

/** Mouse falso: responde a GetFeature e guarda cada pedido enviado. */
type Reply = number[] | ((params: number[]) => number[]);

function fakeMouse(replies: Record<string, Reply>) {
  const featureIndex: Record<number, number> = {
    [Feature.AdjustableDpi]: 0x0a,
    [Feature.SmartShiftEnhanced]: 0x0b,
    [Feature.HiResWheel]: 0x0c,
    [Feature.ThumbWheel]: 0x0d,
    [Feature.ReprogControlsV4]: 0x0e,
  };
  const sent: number[][] = [];
  let listener: ((e: HIDInputReportEvent) => void) | null = null;
  const device = {
    addEventListener: (_: string, l: (e: HIDInputReportEvent) => void) => (listener = l),
    removeEventListener: () => (listener = null),
    sendReport: async (_id: number, data: Uint8Array) => {
      const req = Array.from(data);
      sent.push(req);
      const [, feat, header] = req;
      let body: number[];
      if (feat === 0) {
        body = [featureIndex[(req[3] << 8) | req[4]] ?? 0];
      } else {
        const reply = replies[`${feat}:${header >> 4}`] ?? [];
        body = typeof reply === 'function' ? reply(req.slice(3)) : reply;
      }
      const reply = new Uint8Array(19);
      reply.set([0xff, feat, header, ...body]);
      queueMicrotask(() =>
        listener?.({ reportId: 0x11, data: new DataView(reply.buffer) } as HIDInputReportEvent),
      );
    },
  } as unknown as HIDDevice;
  /** Pedidos que não são GetFeature, como [feature, função, parâmetros…]. */
  const calls = () =>
    sent.filter((r) => r[1] !== 0).map((r) => [r[1], r[2] >> 4, ...r.slice(3, 6)]);
  /** Pedidos completos de uma feature e função: [parâmetros…]. */
  const raw = (feat: number, fn: number) =>
    sent.filter((r) => r[1] === feat && r[2] >> 4 === fn).map((r) => r.slice(3, 8));
  return { device, calls, raw };
}

const MX: MouseModel = LOGITECH_MODELS[0];

describe('LogitechConnection gravando', () => {
  it('DPI: grava fn3 [sensor, alto, baixo] e relê', async () => {
    const { device, calls } = fakeMouse({
      '10:1': [0, 0x00, 0xc8, 0xe0, 0x32, 0x1f, 0x40, 0, 0],
      '10:2': [0, 0x06, 0x40],
    });
    const conn = new LogitechConnection(device, MX);
    await conn.write('dpi', 1612);
    expect(calls()).toContainEqual([0x0a, 3, 0, 0x06, 0x40]); // 1600 = 0x0640
  });

  it('modo da roda: grava fn2 [modo, 0, 0] no SmartShift novo', async () => {
    const { device, calls } = fakeMouse({ '11:1': [1, 10] });
    await new LogitechConnection(device, MX).write('wheelMode', 'ratchet');
    expect(calls()).toContainEqual([0x0b, 2, 2, 0, 0]);
  });

  it('inverter rolagem: liga o bit 0x04 sem mexer nos outros', async () => {
    const { device, calls } = fakeMouse({ '12:1': [0x02] });
    await new LogitechConnection(device, MX).write('wheelInvert', true);
    expect(calls()).toContainEqual([0x0c, 2, 0x06, 0, 0]);
  });

  it('roda lateral: grava fn2 [desvio, inversão] mantendo o desvio', async () => {
    const { device, calls } = fakeMouse({ '13:1': [0, 0] });
    await new LogitechConnection(device, MX).write('thumbWheel', true);
    expect(calls()).toContainEqual([0x0d, 2, 0, 1, 0]);
  });

  describe('botões', () => {
    // Esquerdo: fixo, grupo 1. Voltar e Avançar: reprogramáveis, grupo 3, aceitam grupos 1 e 3.
    const table = [
      [0x00, 0x50, 0x00, 0x38, 0x01, 0x00, 0x01, 0x01, 0x04],
      [0x00, 0x53, 0x00, 0x3c, 0x31, 0x00, 0x03, 0x05, 0x00],
      [0x00, 0x56, 0x00, 0x3e, 0x31, 0x00, 0x03, 0x05, 0x00],
    ];
    const replies: Record<string, Reply> = {
      '14:0': [table.length],
      '14:1': (p) => table[p[0]],
      '14:2': (p) => [p[0], p[1], 0, 0, 0],
    };

    it('lê as funções possíveis e nunca oferece troca do clique esquerdo', async () => {
      const { device } = fakeMouse(replies);
      const snap = await new LogitechConnection(device, MX).read();
      const [left, back] = snap.buttons;
      expect(left.actions).toEqual([]);
      expect(back.actions.map((a) => a.id)).toEqual([0x53, 0x50, 0x56]);
      expect(back.action).toBe(0x53);
    });

    it('troca: grava fn3 [cid, 0, alvo] e relê', async () => {
      const { device, raw } = fakeMouse(replies);
      const conn = new LogitechConnection(device, MX);
      await conn.read();
      await conn.remap(0x53, 0x56);
      expect(raw(0x0e, 3)).toEqual([[0x00, 0x53, 0x00, 0x00, 0x56]]);
    });

    it('recusa trocar o clique esquerdo', async () => {
      const { device } = fakeMouse(replies);
      const conn = new LogitechConnection(device, MX);
      await conn.read();
      await expect(conn.remap(0x50, 0x53)).rejects.toThrow();
    });
  });
});

import { HIDPP_DIRECT_INDEX, HIDPP_LONG_REPORT } from './hidpp';
import { ERROR_TEXT } from './features';

const SW_ID = 0x0a;
const ERROR_FEATURE_INDEX = 0xff;
const PAYLOAD_LENGTH = 19;
const TIMEOUT_MS = 2000;

export class HidppError extends Error {
  constructor(readonly code: number) {
    super(`HID++: ${ERROR_TEXT[code] ?? `erro 0x${code.toString(16)}`}`);
  }
}

/**
 * Pedido e resposta em HID++ 2.0 sobre um HIDDevice.
 * Os pedidos são feitos um de cada vez, e só a resposta com o nosso swId é aceita,
 * já que o mesmo canal pode ser usado por outros programas.
 */
export class HidppTransport {
  private queue: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly device: HIDDevice,
    private readonly deviceIndex = HIDPP_DIRECT_INDEX,
  ) {}

  request(featureIndex: number, fn: number, params: number[] = []): Promise<Uint8Array> {
    const run = () => this.exchange(featureIndex, fn, params);
    const result = this.queue.then(run, run);
    this.queue = result.catch(() => undefined);
    return result;
  }

  private exchange(featureIndex: number, fn: number, params: number[]): Promise<Uint8Array> {
    const header = (fn << 4) | SW_ID;
    const payload = new Uint8Array(new ArrayBuffer(PAYLOAD_LENGTH));
    payload[0] = this.deviceIndex;
    payload[1] = featureIndex;
    payload[2] = header;
    params.forEach((p, i) => (payload[3 + i] = p));

    return new Promise((resolve, reject) => {
      const finish = (action: () => void) => {
        clearTimeout(timer);
        this.device.removeEventListener('inputreport', onReport);
        action();
      };
      const onReport = (e: HIDInputReportEvent) => {
        if (e.reportId !== HIDPP_LONG_REPORT) return;
        const d = new Uint8Array(e.data.buffer, e.data.byteOffset, e.data.byteLength);
        if (d[0] !== this.deviceIndex) return;
        if (d[1] === ERROR_FEATURE_INDEX && d[2] === featureIndex && d[3] === header) {
          finish(() => reject(new HidppError(d[4])));
        } else if (d[1] === featureIndex && d[2] === header) {
          finish(() => resolve(d.slice(3)));
        }
      };
      const timer = setTimeout(
        () => finish(() => reject(new Error('o mouse não respondeu'))),
        TIMEOUT_MS,
      );

      this.device.addEventListener('inputreport', onReport);
      this.device.sendReport(HIDPP_LONG_REPORT, payload).catch((err) => finish(() => reject(err)));
    });
  }
}

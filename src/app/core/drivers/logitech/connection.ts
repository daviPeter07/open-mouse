import { CapabilityId } from '../../mouse/capabilities';
import { MouseConnection } from '../driver';
import { ButtonInfo, MouseModel, MouseSnapshot, Setting, SettingValue } from '../model';
import { ACTION_NAMES, Feature, WANTED_FEATURES } from './features';
import { HidppTransport } from './hidpp-transport';
import {
  ControlInfo,
  DpiRange,
  parseBattery,
  parseControlInfo,
  parseDpi,
  parseDpiList,
  parseHiResWheelCaps,
  parseHiResWheelInverted,
  parseMapping,
  parseRatchetMode,
  remapTargets,
} from './parsers';

/**
 * Funções e formatos de cada feature, conferidos no Solaar
 * (lib/logitech_receiver/settings_templates.py):
 * - AdjustableDpi 0x2201: lista fn1 [sensor], lê fn2 [sensor], grava fn3 [sensor, dpi u16].
 * - SmartShift 0x2110: lê fn0, grava fn1. SmartShiftEnhanced 0x2111: lê fn1, grava fn2.
 *   Gravação [modo, limite, padrão]; 1 = livre, 2 = com passos, 0 = não mexer.
 * - HiResWheel 0x2121: lê fn1 e grava fn2 o byte de modo; o bit 0x04 inverte.
 * - ThumbWheel 0x2150: lê fn1 e grava fn2 [desvio, inversão].
 * - ReprogControlsV4 0x1B04: fn1 [índice] descreve o controle (cid, flags, grupo, máscara);
 *   fn2 [cid] diz para onde ele aponta; fn3 [cid, 0, alvo] troca (flags 0 não mexe no desvio).
 */
const SENSOR = 0;
const HIRES_INVERT_BIT = 0x04;
const RATCHET_MODE = { free: 1, ratchet: 2 } as const;

/** Conexão com um mouse Logitech via HID++ 2.0. */
export class LogitechConnection implements MouseConnection {
  private readonly transport: HidppTransport;
  private index: Map<number, number> | null = null;
  private dpiRange: DpiRange | null = null;
  private controls: ControlInfo[] = [];

  constructor(
    device: HIDDevice,
    private readonly model: MouseModel,
  ) {
    this.transport = new HidppTransport(device);
  }

  async read(): Promise<MouseSnapshot> {
    const snap: MouseSnapshot = { settings: {}, buttons: [], notes: [] };
    const index = await this.features();
    const set = snap.settings;

    const attempt = async (label: string, job: () => Promise<void>) => {
      try {
        await job();
      } catch (e) {
        snap.notes.push(`${label}: ${e instanceof Error ? e.message : String(e)}`);
      }
    };

    await attempt('bateria', async () => {
      const i = index.get(Feature.UnifiedBattery);
      if (!i) return;
      const b = parseBattery(await this.transport.request(i, 1));
      const state = {
        discharging: '',
        charging: ' (carregando)',
        full: ' (carregada)',
        error: ' (erro)',
      };
      set.battery = { kind: 'info', value: `${b.percent}%${state[b.state]}` };
    });
    await attempt('DPI', async () => {
      const s = await this.readDpi();
      if (s) set.dpi = s;
    });
    await attempt('roda', async () => {
      const i = index.get(Feature.HiResWheel);
      if (!i) return;
      const caps = parseHiResWheelCaps(await this.transport.request(i, 0));
      set.wheelSpeed = { kind: 'info', value: `Alta resolução, ${caps.multiplier}× mais precisa` };
      if (caps.hasInvert) set.wheelInvert = await this.readWheelInvert(i);
    });
    await attempt('SmartShift', async () => {
      const s = await this.readWheelMode();
      if (s) set.wheelMode = s;
    });
    await attempt('roda lateral', async () => {
      const s = await this.readThumbInvert();
      if (s) set.thumbWheel = s;
    });
    await attempt('troca de computador', async () => {
      if (index.has(Feature.ChangeHost)) set.easySwitch = { kind: 'info', value: 'Disponível' };
    });
    await attempt('botões', async () => {
      const i = index.get(Feature.ReprogControlsV4);
      if (!i) return;
      const count = (await this.transport.request(i, 0))[0];
      const controls: ControlInfo[] = [];
      for (let n = 0; n < count; n++) {
        controls.push(parseControlInfo(await this.transport.request(i, 1, [n])));
      }
      this.controls = controls;
      for (const c of controls.filter((c) => !c.virtual))
        snap.buttons.push(await this.readButton(c));
      const programmable = snap.buttons.filter((b) => b.actions.length > 1).length;
      set.buttonRemap = { kind: 'info', value: `${programmable} de ${count} podem ser trocados` };
    });

    return snap;
  }

  async write(id: CapabilityId, value: SettingValue): Promise<Setting> {
    const index = await this.features();
    switch (id) {
      case 'dpi': {
        const i = index.get(Feature.AdjustableDpi);
        if (!this.dpiRange) await this.readDpi();
        const range = this.dpiRange;
        if (!i || !range || typeof value !== 'number') break;
        const dpi = snapToRange(value, range);
        await this.transport.request(i, 3, [SENSOR, dpi >> 8, dpi & 0xff]);
        return (await this.readDpi())!;
      }
      case 'wheelMode': {
        if (value !== 'free' && value !== 'ratchet') break;
        const target = this.ratchetFeature(index);
        if (!target) break;
        // Só troca o modo: limite e padrão em 0 ficam como estão.
        await this.transport.request(target.index, target.write, [RATCHET_MODE[value], 0, 0]);
        return (await this.readWheelMode())!;
      }
      case 'wheelInvert': {
        const i = index.get(Feature.HiResWheel);
        if (!i || typeof value !== 'boolean') break;
        // Preserva os outros bits do modo (resolução e desvio para o software).
        const mode = (await this.transport.request(i, 1))[0];
        const next = value ? mode | HIRES_INVERT_BIT : mode & ~HIRES_INVERT_BIT;
        await this.transport.request(i, 2, [next]);
        return this.readWheelInvert(i);
      }
      case 'thumbWheel': {
        const i = index.get(Feature.ThumbWheel);
        if (!i || typeof value !== 'boolean') break;
        const divert = (await this.transport.request(i, 1))[0];
        await this.transport.request(i, 2, [divert, value ? 1 : 0]);
        return (await this.readThumbInvert())!;
      }
    }
    throw new Error(`não é possível gravar ${id}`);
  }

  async remap(buttonId: number, actionId: number): Promise<ButtonInfo> {
    const i = (await this.features()).get(Feature.ReprogControlsV4);
    const control = this.controls.find((c) => c.cid === buttonId);
    if (!i || !control) throw new Error('botão desconhecido');
    if (!control.reprogrammable || !remapTargets(control, this.controls).includes(actionId)) {
      throw new Error('o botão não aceita essa função');
    }
    await this.transport.request(i, 3, [
      buttonId >> 8,
      buttonId & 0xff,
      0,
      actionId >> 8,
      actionId & 0xff,
    ]);
    return this.readButton(control);
  }

  private async readButton(c: ControlInfo): Promise<ButtonInfo> {
    // Só botões que o mouse marca como reprogramáveis: o clique esquerdo nunca é trocado.
    const targets = c.reprogrammable ? remapTargets(c, this.controls) : [];
    const button: ButtonInfo = {
      id: c.cid,
      name: c.name,
      reprogrammable: c.reprogrammable,
      actions: targets.length > 1 ? targets.map((t) => ({ id: t, name: actionName(t) })) : [],
    };
    if (button.actions.length) {
      const i = (await this.features()).get(Feature.ReprogControlsV4)!;
      button.action = parseMapping(await this.transport.request(i, 2, [c.cid >> 8, c.cid & 0xff]));
    }
    return button;
  }

  private async readDpi(): Promise<Setting | null> {
    const i = (await this.features()).get(Feature.AdjustableDpi);
    if (!i) return null;
    if (!this.dpiRange) {
      // A faixa vem do próprio mouse; a ficha técnica só cobre o caso de a leitura falhar.
      const list = await this.transport.request(i, 1, [SENSOR]).catch(() => null);
      this.dpiRange = (list && parseDpiList(list.slice(1))) ?? this.model.specs?.dpi ?? null;
    }
    const dpi = parseDpi(await this.transport.request(i, 2, [SENSOR]));
    return this.dpiRange
      ? {
          kind: 'range',
          value: dpi,
          ...this.dpiRange,
          unit: 'DPI',
          writable: true,
          levels: true,
        }
      : { kind: 'info', value: `${dpi} DPI` };
  }

  private async readWheelMode(): Promise<Setting | null> {
    const target = this.ratchetFeature(await this.features());
    if (!target) return null;
    const r = parseRatchetMode(await this.transport.request(target.index, target.read));
    return {
      kind: 'choice',
      value: r.mode,
      writable: true,
      options: [
        { value: 'ratchet', label: 'Com passos' },
        { value: 'free', label: 'Livre' },
      ],
    };
  }

  private async readWheelInvert(i: number): Promise<Setting> {
    const inverted = parseHiResWheelInverted(await this.transport.request(i, 1));
    return { kind: 'toggle', value: inverted, writable: true };
  }

  private async readThumbInvert(): Promise<Setting | null> {
    const i = (await this.features()).get(Feature.ThumbWheel);
    if (!i) return null;
    const r = await this.transport.request(i, 1);
    return { kind: 'toggle', label: 'Inverter roda lateral', value: r[1] === 1, writable: true };
  }

  /** A versão nova do SmartShift tem as funções deslocadas em uma posição. */
  private ratchetFeature(index: Map<number, number>) {
    const enhanced = index.get(Feature.SmartShiftEnhanced);
    if (enhanced) return { index: enhanced, read: 1, write: 2 };
    const classic = index.get(Feature.SmartShift);
    if (classic) return { index: classic, read: 0, write: 1 };
    return null;
  }

  /** IRoot.GetFeature para cada feature de interesse. Índice 0 significa que ela não existe. */
  private async features(): Promise<Map<number, number>> {
    if (this.index) return this.index;
    const found = new Map<number, number>();
    for (const id of WANTED_FEATURES) {
      const reply = await this.transport.request(Feature.Root, 0, [id >> 8, id & 0xff]);
      if (reply[0] !== 0) found.set(id, reply[0]);
    }
    return (this.index = found);
  }
}

function actionName(cid: number): string {
  return ACTION_NAMES[cid] ?? `Função 0x${cid.toString(16).toUpperCase()}`;
}

/** Encaixa o valor na faixa e no passo que o mouse aceita. */
export function snapToRange(value: number, range: DpiRange): number {
  const stepped = range.min + Math.round((value - range.min) / range.step) * range.step;
  return Math.min(range.max, Math.max(range.min, stepped));
}

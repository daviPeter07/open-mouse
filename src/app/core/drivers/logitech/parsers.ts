import { CONTROL_NAMES } from './features';

/**
 * Funções puras que interpretam os bytes de resposta do HID++.
 * Recebem só os parâmetros (depois do cabeçalho de 3 bytes) e não tocam no dispositivo.
 */

const word = (r: Uint8Array, offset: number) => (r[offset] << 8) | r[offset + 1];

export interface ControlInfo {
  cid: number;
  name: string;
  reprogrammable: boolean;
  divertable: boolean;
  /** Existe só no software (ex.: gesto virtual), não é um botão físico. */
  virtual: boolean;
  /** Grupo do controle (0 = nenhum) e máscara dos grupos cujas funções ele pode assumir. */
  group: number;
  groupMask: number;
}

const KEY_VIRTUAL = 0x80;
const KEY_REPROGRAMMABLE = 0x10;
const KEY_DIVERTABLE = 0x20;

export function parseControlInfo(r: Uint8Array): ControlInfo {
  const cid = word(r, 0);
  const flags = r[4] | (r[8] << 8);
  return {
    cid,
    name: CONTROL_NAMES[cid] ?? `Controle 0x${cid.toString(16).toUpperCase()}`,
    reprogrammable: (flags & KEY_REPROGRAMMABLE) !== 0,
    divertable: (flags & KEY_DIVERTABLE) !== 0,
    virtual: (flags & KEY_VIRTUAL) !== 0,
    group: r[6],
    groupMask: r[7],
  };
}

/**
 * Para quais funções cada controle pode ser trocado, como o Solaar calcula:
 * ele mesmo, mais todo controle de um grupo cujo bit está na sua máscara
 * (bit 0 = grupo 1, bit 1 = grupo 2...). Sem máscara, não dá para trocar.
 */
export function remapTargets(control: ControlInfo, all: readonly ControlInfo[]): number[] {
  if (!control.groupMask) return [];
  const targets = [control.cid];
  for (const other of all) {
    if (!other.group || targets.includes(other.cid)) continue;
    if (control.groupMask & (1 << (other.group - 1))) targets.push(other.cid);
  }
  return targets;
}

/** getCidReporting (fn2): bytes 3-4 dizem para onde o controle aponta; 0 é ele mesmo. */
export function parseMapping(r: Uint8Array): number {
  const cid = word(r, 0);
  const mapped = word(r, 3);
  return mapped === 0 ? cid : mapped;
}

export interface BatteryReading {
  percent: number;
  state: 'discharging' | 'charging' | 'full' | 'error';
}

export function parseBattery(r: Uint8Array): BatteryReading {
  const status = r[2];
  const state =
    status === 0 ? 'discharging' : status === 3 ? 'full' : status <= 4 ? 'charging' : 'error';
  return { percent: r[0], state };
}

export function parseDpi(r: Uint8Array): number {
  return word(r, 1);
}

export interface DpiRange {
  min: number;
  max: number;
  step: number;
}

/**
 * Lista de DPIs aceitos (0x2201, função 1), como o Solaar lê: palavras de 16 bits,
 * zero encerra, e uma palavra com os 3 bits altos ligados (0xE000) é um passo
 * entre o valor anterior e o seguinte. Recebe a resposta sem o byte do sensor.
 */
export function parseDpiList(r: Uint8Array): DpiRange | null {
  const values: number[] = [];
  let step = 0;
  for (let i = 0; i + 1 < r.length;) {
    const val = word(r, i);
    if (val === 0) break;
    if (val >> 13 === 0b111) {
      step = val & 0x1fff;
      if (i + 3 >= r.length) break;
      values.push(word(r, i + 2));
      i += 4;
    } else {
      values.push(val);
      i += 2;
    }
  }
  if (values.length === 0) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (!step) {
    const gaps = values
      .slice(1)
      .map((v, k) => v - values[k])
      .filter((g) => g > 0);
    step = gaps.length ? Math.min(...gaps) : 50;
  }
  return { min, max, step };
}

export interface HiResWheelCaps {
  multiplier: number;
  hasInvert: boolean;
  hasRatchet: boolean;
}

export function parseHiResWheelCaps(r: Uint8Array): HiResWheelCaps {
  return { multiplier: r[0], hasInvert: (r[1] & 0x08) !== 0, hasRatchet: (r[1] & 0x04) !== 0 };
}

export function parseHiResWheelInverted(r: Uint8Array): boolean {
  return (r[0] & 0x04) !== 0;
}

export interface RatchetMode {
  mode: 'free' | 'ratchet' | 'unknown';
  threshold: number;
}

export function parseRatchetMode(r: Uint8Array): RatchetMode {
  const mode = r[0] === 1 ? 'free' : r[0] === 2 ? 'ratchet' : 'unknown';
  return { mode, threshold: r[1] };
}

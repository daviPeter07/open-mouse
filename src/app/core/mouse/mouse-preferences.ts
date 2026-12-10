import { Injectable, signal } from '@angular/core';
import { SettingValue } from '../drivers/model';
import { CapabilityId } from './capabilities';

const STORAGE_KEY = 'open-mouse.preferences.v1';

/** No máximo 5 níveis de DPI, para a escolha continuar rápida. */
export const MAX_LEVELS = 5;
const DEFAULT_LEVELS = [400, 800, 1600, 3200];

interface ModelPreferences {
  /** Últimos valores gravados, reaplicados quando o mouse reconecta. */
  values?: Partial<Record<CapabilityId, SettingValue>>;
  /** Níveis definidos pela pessoa para configurações de faixa, como o DPI. */
  levels?: Partial<Record<CapabilityId, number[]>>;
  /** Função escolhida para cada botão, pelo id do botão. */
  buttons?: Record<string, number>;
}

type Store = Record<string, ModelPreferences>;

function load(): Store {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Store) : {};
  } catch {
    return {};
  }
}

export interface LevelRange {
  min: number;
  max: number;
  step: number;
}

/** Encaixa no passo e na faixa, tira repetidos, ordena e limita a 5. */
export function normalizeLevels(levels: readonly number[], range: LevelRange): number[] {
  const snapped = levels
    .filter((v) => Number.isFinite(v))
    .map((v) => {
      const stepped = range.min + Math.round((v - range.min) / range.step) * range.step;
      return Math.min(range.max, Math.max(range.min, stepped));
    });
  return [...new Set(snapped)].sort((a, b) => a - b).slice(0, MAX_LEVELS);
}

/**
 * Preferências por modelo de mouse, guardadas só neste navegador.
 * Muitos mouses esquecem as configurações ao desligar; daqui elas são reaplicadas.
 */
@Injectable({ providedIn: 'root' })
export class MousePreferences {
  private readonly store = signal<Store>(load());

  valuesOf(modelId: string): Partial<Record<CapabilityId, SettingValue>> {
    return this.store()[modelId]?.values ?? {};
  }

  remember(modelId: string, id: CapabilityId, value: SettingValue): void {
    this.update(modelId, (p) => ({ ...p, values: { ...p.values, [id]: value } }));
  }

  buttonsOf(modelId: string): Record<string, number> {
    return this.store()[modelId]?.buttons ?? {};
  }

  rememberButton(modelId: string, buttonId: number, actionId: number): void {
    this.update(modelId, (p) => ({ ...p, buttons: { ...p.buttons, [buttonId]: actionId } }));
  }

  levelsOf(modelId: string, id: CapabilityId, range: LevelRange): number[] {
    const saved = this.store()[modelId]?.levels?.[id];
    const levels = normalizeLevels(saved ?? DEFAULT_LEVELS, range);
    return levels.length ? levels : [range.min];
  }

  setLevels(modelId: string, id: CapabilityId, levels: number[]): void {
    this.update(modelId, (p) => ({ ...p, levels: { ...p.levels, [id]: levels } }));
  }

  private update(modelId: string, change: (p: ModelPreferences) => ModelPreferences): void {
    this.store.update((all) => ({ ...all, [modelId]: change(all[modelId] ?? {}) }));
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.store()));
    } catch {
      // Sem armazenamento (modo privado): segue funcionando, só não lembra.
    }
  }
}

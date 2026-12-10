import { CapabilityId } from '../mouse/capabilities';

/**
 * Tipos que todas as marcas compartilham. A interface só conhece estes tipos,
 * nunca os detalhes de protocolo de uma marca.
 */

/**
 * known: sabemos como falar com o mouse.
 * needs-research: o protocolo ainda é desconhecido.
 * browser-blocked: o navegador não expõe a interface de configuração.
 */
export type SupportStatus = 'known' | 'needs-research' | 'browser-blocked';

export type Connection = 'bluetooth' | 'dongle' | 'usb';

export interface MouseModel {
  id: string;
  brand: string;
  name: string;
  vendorId: number;
  productId: number;
  connection: Connection;
  support: SupportStatus;
  /** Pasta do modelo no catálogo de imagens. Sem ela, usamos o desenho genérico. */
  imageDepot?: string;
  /** Dados de ficha técnica que o protocolo não informa. */
  specs?: { dpi?: { min: number; max: number; step: number } };
  /** Capacidades esperadas pelo modelo. O driver confirma lendo o dispositivo. */
  capabilities: readonly CapabilityId[];
  /** Nota interna para quem mantém o catálogo. Não aparece na interface. */
  note: string;
}

export interface ButtonAction {
  id: number;
  name: string;
}

export interface ButtonInfo {
  id: number;
  name: string;
  reprogrammable: boolean;
  /** Funções que o botão pode assumir. A primeira é a padrão. Vazio: não dá para trocar. */
  actions: ButtonAction[];
  /** Função atual. */
  action?: number;
}

/**
 * Controles genéricos. O driver descreve cada configuração com um destes tipos,
 * e a interface sabe desenhar todos eles sem conhecer a marca.
 */
interface BaseSetting {
  /** Troca o rótulo padrão da capacidade, quando o controle é mais específico. */
  label?: string;
  /** O driver sabe gravar este valor no mouse. */
  writable?: boolean;
}

export interface RangeSetting extends BaseSetting {
  kind: 'range';
  value: number;
  min: number;
  max: number;
  step: number;
  unit?: string;
  /**
   * Escolher entre níveis definidos pela pessoa em vez de arrastar livremente.
   * Para o DPI, um deslize acidental pode deixar o ponteiro inutilizável.
   */
  levels?: boolean;
}

export interface ToggleSetting extends BaseSetting {
  kind: 'toggle';
  value: boolean;
}

export interface ChoiceSetting extends BaseSetting {
  kind: 'choice';
  value: string;
  options: { value: string; label: string }[];
}

export interface InfoSetting extends BaseSetting {
  kind: 'info';
  value: string;
}

export type Setting = RangeSetting | ToggleSetting | ChoiceSetting | InfoSetting;

export type SettingValue = number | boolean | string;

/** Estado atual do mouse, já traduzido para termos que a interface entende. */
export interface MouseSnapshot {
  settings: Partial<Record<CapabilityId, Setting>>;
  buttons: ButtonInfo[];
  /** Leituras que falharam. Uma falha não derruba as outras. */
  notes: string[];
}

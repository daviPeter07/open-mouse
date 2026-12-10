import { CapabilityId } from '../mouse/capabilities';
import { ButtonInfo, MouseModel, MouseSnapshot, Setting, SettingValue } from './model';

/**
 * Contrato que cada marca implementa. Para suportar uma marca nova, basta criar
 * um driver e registrá-lo em registry.ts; nenhuma tela precisa mudar.
 */
export interface MouseDriver {
  /** Identificador estável, por exemplo 'logitech'. */
  readonly id: string;
  readonly brand: string;
  /** O que o seletor do navegador deve mostrar. Só mouses, nunca teclados. */
  readonly filters: readonly HIDDeviceFilter[];
  /** Devolve o modelo se este driver reconhece o dispositivo. */
  identify(device: HIDDevice): MouseModel | null;
  /**
   * Abre a conexão de configuração. Ausente quando o mouse é reconhecido
   * mas ainda não sabemos falar com ele.
   */
  connect?(interfaces: readonly HIDDevice[], model: MouseModel): Promise<MouseConnection>;
}

export interface MouseConnection {
  read(): Promise<MouseSnapshot>;
  /** Grava um valor e devolve a configuração relida do mouse. */
  write(id: CapabilityId, value: SettingValue): Promise<Setting>;
  /** Troca a função de um botão e devolve o botão relido do mouse. */
  remap?(buttonId: number, actionId: number): Promise<ButtonInfo>;
}

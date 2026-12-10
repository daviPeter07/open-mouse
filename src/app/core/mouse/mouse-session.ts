import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { ConnectedMouse } from '../hid/hid.models';
import { MouseConnection } from '../drivers/driver';
import { MouseSnapshot, Setting, SettingValue } from '../drivers/model';
import { CapabilityId } from './capabilities';
import { MousePreferences } from './mouse-preferences';
import { MouseStore } from './mouse-store';

const RETRY_DELAY_MS = 800;

export interface MouseState {
  status: 'loading' | 'ready' | 'error';
  error?: string;
  snapshot?: MouseSnapshot;
  /** Botões sendo trocados agora, pelo id. */
  remapping?: Record<number, boolean>;
  /** Última falha ao trocar cada botão. */
  remapFailed?: Record<number, string>;
  /** Configurações sendo gravadas agora. */
  saving?: Partial<Record<CapabilityId, boolean>>;
  /** Última falha ao gravar cada configuração. */
  failed?: Partial<Record<CapabilityId, string>>;
}

/** Lê e grava as configurações de cada mouse conectado, pelo driver da marca. */
@Injectable({ providedIn: 'root' })
export class MouseSession {
  private readonly store = inject(MouseStore);
  private readonly preferences = inject(MousePreferences);

  private readonly states = signal<Record<string, MouseState>>({});
  private readonly attempted = new Set<string>();
  private readonly connections = new Map<string, MouseConnection>();
  /** Gravações em andamento e o próximo valor esperando, por mouse e configuração. */
  private readonly writing = new Set<string>();
  private readonly queued = new Map<string, SettingValue>();

  readonly current = computed<MouseState | null>(() => {
    const mouse = this.store.selected();
    return mouse ? (this.states()[mouse.id] ?? null) : null;
  });

  constructor() {
    // Lê todos os mouses conectados, para os cartões já mostrarem bateria.
    effect(() => {
      const mice = this.store.mice();
      const fresh = mice.filter((m) => !this.attempted.has(m.id));
      untracked(() => {
        // Mouse que saiu: esquece a conexão, para ler de novo quando voltar.
        for (const id of this.attempted) {
          if (mice.some((m) => m.id === id)) continue;
          this.attempted.delete(id);
          this.connections.delete(id);
        }
        fresh.forEach((m) => {
          this.attempted.add(m.id);
          void this.load(m);
        });
      });
    });
  }

  stateOf(id: string): MouseState | null {
    return this.states()[id] ?? null;
  }

  reload(): void {
    const mouse = this.store.selected();
    if (mouse) void this.load(mouse);
  }

  /**
   * Grava no mouse selecionado e mostra o valor que o mouse confirmou.
   * Se chegar um valor novo enquanto outro ainda está sendo gravado (como ao arrastar
   * uma barra), só o mais recente espera; os do meio são descartados. A tela só
   * recebe a confirmação final, para não mostrar valores que já ficaram para trás.
   */
  async write(id: CapabilityId, value: SettingValue): Promise<void> {
    const mouse = this.store.selected();
    const connection = mouse && this.connections.get(mouse.id);
    if (!mouse || !connection) return;

    const key = `${mouse.id}:${id}`;
    if (this.writing.has(key)) {
      this.queued.set(key, value);
      return;
    }
    this.writing.add(key);
    this.patch(mouse.id, (s) => ({
      saving: { ...s.saving, [id]: true },
      failed: { ...s.failed, [id]: undefined },
    }));

    let next: SettingValue | undefined = value;
    let confirmed: Setting | undefined;
    try {
      while (next !== undefined) {
        const current: SettingValue = next;
        this.queued.delete(key);
        confirmed = await connection.write(id, current);
        next = this.queued.get(key);
      }
    } catch (e) {
      const error = e instanceof Error ? e.message : String(e);
      console.warn(`open-mouse: ${mouse.model.name}: gravar ${id}: ${error}`);
      this.patch(mouse.id, (s) => ({ failed: { ...s.failed, [id]: error } }));
    } finally {
      this.queued.delete(key);
      this.writing.delete(key);
      if (confirmed) {
        // Guarda o que o mouse confirmou, que pode ter sido ajustado ao passo dele.
        this.preferences.remember(mouse.model.id, id, confirmed.value);
        const final = confirmed;
        this.patch(mouse.id, (s) => ({
          snapshot: s.snapshot && {
            ...s.snapshot,
            settings: { ...s.snapshot.settings, [id]: final },
          },
        }));
      }
      this.patch(mouse.id, (s) => ({ saving: { ...s.saving, [id]: false } }));
    }
  }

  /** Troca a função de um botão do mouse selecionado e mostra o que o mouse confirmou. */
  async remapButton(buttonId: number, actionId: number): Promise<void> {
    const mouse = this.store.selected();
    const connection = mouse && this.connections.get(mouse.id);
    if (!mouse || !connection?.remap) return;

    this.patch(mouse.id, (s) => ({
      remapping: { ...s.remapping, [buttonId]: true },
      remapFailed: { ...s.remapFailed, [buttonId]: '' },
    }));
    try {
      const button = await connection.remap(buttonId, actionId);
      if (button.action !== undefined) {
        this.preferences.rememberButton(mouse.model.id, buttonId, button.action);
      }
      this.patch(mouse.id, (s) => ({
        snapshot: s.snapshot && {
          ...s.snapshot,
          buttons: s.snapshot.buttons.map((b) => (b.id === buttonId ? button : b)),
        },
      }));
    } catch (e) {
      const error = e instanceof Error ? e.message : String(e);
      console.warn(`open-mouse: ${mouse.model.name}: trocar botão ${buttonId}: ${error}`);
      this.patch(mouse.id, (s) => ({ remapFailed: { ...s.remapFailed, [buttonId]: error } }));
    } finally {
      this.patch(mouse.id, (s) => ({ remapping: { ...s.remapping, [buttonId]: false } }));
    }
  }

  private async load(mouse: ConnectedMouse): Promise<void> {
    const driver = mouse.driver;
    if (!driver.connect) return;

    this.setState(mouse.id, { status: 'loading' });
    try {
      let connection = this.connections.get(mouse.id);
      if (!connection) {
        connection = await driver.connect(
          mouse.interfaces.map((i) => i.device),
          mouse.model,
        );
        this.connections.set(mouse.id, connection);
      }
      const snapshot = await this.readWithRetry(connection);
      await this.reapply(mouse, connection, snapshot);
      snapshot.notes.forEach((n) => console.warn(`open-mouse: ${mouse.model.name}: ${n}`));
      this.setState(mouse.id, { status: 'ready', snapshot });
    } catch (e) {
      const error = e instanceof Error ? e.message : String(e);
      console.warn(`open-mouse: ${mouse.model.name}: ${error}`);
      this.connections.delete(mouse.id);
      this.setState(mouse.id, { status: 'error', error });
    }
  }

  /** Logo depois de religar, o mouse às vezes demora a responder: tenta mais uma vez. */
  private async readWithRetry(connection: MouseConnection): Promise<MouseSnapshot> {
    try {
      return await connection.read();
    } catch {
      await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
      return connection.read();
    }
  }

  /**
   * Muitos mouses voltam ao padrão de fábrica quando desligam. Reaplica o que a
   * pessoa escolheu da última vez, e só o que for diferente do que o mouse informou.
   */
  private async reapply(
    mouse: ConnectedMouse,
    connection: MouseConnection,
    snapshot: MouseSnapshot,
  ): Promise<void> {
    const saved = this.preferences.valuesOf(mouse.model.id);
    for (const [key, value] of Object.entries(saved)) {
      const id = key as CapabilityId;
      const current = snapshot.settings[id];
      if (!current?.writable || value === undefined || current.value === value) continue;
      try {
        snapshot.settings[id] = await connection.write(id, value);
      } catch (e) {
        snapshot.notes.push(`reaplicar ${id}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }

    if (!connection.remap) return;
    for (const [key, actionId] of Object.entries(this.preferences.buttonsOf(mouse.model.id))) {
      const index = snapshot.buttons.findIndex((b) => b.id === Number(key));
      const button = snapshot.buttons[index];
      if (!button || button.action === actionId || !button.actions.some((a) => a.id === actionId)) {
        continue;
      }
      try {
        snapshot.buttons[index] = await connection.remap(button.id, actionId);
      } catch (e) {
        snapshot.notes.push(
          `reaplicar botão ${key}: ${e instanceof Error ? e.message : String(e)}`,
        );
      }
    }
  }

  private setState(id: string, state: MouseState): void {
    this.states.update((all) => ({ ...all, [id]: state }));
  }

  private patch(id: string, change: (s: MouseState) => Partial<MouseState>): void {
    this.states.update((all) => {
      const current = all[id];
      return current ? { ...all, [id]: { ...current, ...change(current) } } : all;
    });
  }
}

import { Injectable, computed, signal } from '@angular/core';
import { BROWSER_FILTERS, identify } from '../drivers/registry';
import { toCollectionInfo } from './hid-format';
import { ConnectedMouse, DeviceInfo } from './hid.models';

function groupByModel(devices: DeviceInfo[]): ConnectedMouse[] {
  const byModel = new Map<string, ConnectedMouse>();
  for (const d of devices) {
    const mouse = byModel.get(d.model.id) ?? {
      id: d.model.id,
      model: d.model,
      driver: d.driver,
      interfaces: [],
    };
    mouse.interfaces.push(d);
    byModel.set(d.model.id, mouse);
  }
  return [...byModel.values()];
}

@Injectable({ providedIn: 'root' })
export class HidService {
  readonly supported = typeof navigator !== 'undefined' && 'hid' in navigator;
  readonly devices = signal<DeviceInfo[]>([]);
  /** Vira true depois da primeira leitura dos dispositivos já autorizados. */
  readonly ready = signal(false);
  readonly mice = computed<ConnectedMouse[]>(() => groupByModel(this.devices()));

  private readonly ids = new WeakMap<HIDDevice, string>();
  private idCounter = 0;

  constructor() {
    if (!this.supported) return;
    navigator.hid.addEventListener('connect', () => void this.refresh());
    navigator.hid.addEventListener('disconnect', () => void this.refresh());
    void this.refresh();
  }

  /** Abre o seletor do navegador. Devolve o id do mouse escolhido, se houver. */
  async request(): Promise<string | null> {
    if (!this.supported) return null;
    let chosen: HIDDevice[] = [];
    try {
      // Só o que os drivers aceitam: teclados e outros dispositivos nem aparecem na lista.
      chosen = await navigator.hid.requestDevice({ filters: BROWSER_FILTERS });
    } catch (e) {
      console.warn('open-mouse: seletor de dispositivos falhou', e);
    }
    await this.refresh();
    const first = chosen[0];
    return first ? (identify(first)?.model.id ?? null) : null;
  }

  async refresh(): Promise<void> {
    const granted = await navigator.hid.getDevices();
    this.devices.set(granted.flatMap((d) => this.describe(d) ?? []));
    this.ready.set(true);
  }

  private describe(device: HIDDevice): DeviceInfo | null {
    const found = identify(device);
    if (!found) return null;
    return {
      id: this.idFor(device),
      device,
      name: device.productName || 'Dispositivo sem nome',
      vendorId: device.vendorId,
      productId: device.productId,
      opened: device.opened,
      collections: device.collections.map(toCollectionInfo),
      model: found.model,
      driver: found.driver,
    };
  }

  /** Um mesmo mouse pode aparecer como várias interfaces, então nome e VID/PID não bastam. */
  private idFor(device: HIDDevice): string {
    let id = this.ids.get(device);
    if (!id) {
      id = `hid-${this.idCounter++}`;
      this.ids.set(device, id);
    }
    return id;
  }
}

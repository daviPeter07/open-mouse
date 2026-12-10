import { Injectable, signal } from '@angular/core';

/**
 * Fotos (renders) dos produtos. Vêm do catálogo que o projeto OpenLogi hospeda,
 * extraído do Logi Options+ e do G Hub, então só existem para mouses Logitech.
 * Cada imagem é baixada uma vez e guardada no Cache Storage: depois disso,
 * funciona offline.
 */

export type ImageView = 'front' | 'side' | 'back';

const BASE_URL = 'https://assets.openlogi.org/v1/devices/';
const CACHE_NAME = 'open-mouse-device-images-v1';

const FILE_BY_VIEW: Record<ImageView, string> = {
  front: 'front_core.png',
  side: 'side_core.png',
  back: 'back_core.png',
};

/** undefined: carregando. null: não há imagem. string: URL local pronta para usar. */
export type ImageState = string | null | undefined;

/** Posição de um botão sobre a foto lateral, em porcentagem da imagem. */
export interface ButtonMarker {
  buttonId: number;
  x: number;
  y: number;
}

export interface ButtonLayout {
  /** Proporção da foto (largura / altura), para alinhar os marcadores. */
  aspect: number;
  markers: ButtonMarker[];
}

interface CoreMetadata {
  images?: {
    key: string;
    origin?: { width: number; height: number };
    assignments?: { slotId: string; marker: { x: number; y: number } }[];
  }[];
}

/**
 * Lê as posições dos botões do core_metadata.json. O id de cada posição termina
 * em "_c<cid em decimal>", que é o mesmo código que o mouse usa para o botão.
 */
export function parseButtonLayout(meta: CoreMetadata): ButtonLayout | null {
  const image = meta.images?.find((i) => i.key === 'device_buttons_image');
  if (!image?.origin) return null;
  const markers = (image.assignments ?? []).flatMap((a) => {
    const match = /_c(\d+)$/.exec(a.slotId);
    return match ? [{ buttonId: Number(match[1]), x: a.marker.x, y: a.marker.y }] : [];
  });
  return markers.length ? { aspect: image.origin.width / image.origin.height, markers } : null;
}

@Injectable({ providedIn: 'root' })
export class DeviceImages {
  private readonly loaded = signal<Record<string, string | null>>({});
  private readonly pending = new Set<string>();
  private readonly layouts = signal<Record<string, ButtonLayout | null>>({});

  /** Posições dos botões para a foto lateral. undefined: carregando. null: não há. */
  buttonLayout(depot: string | undefined): ButtonLayout | null | undefined {
    if (!depot) return null;
    const url = `${BASE_URL}${depot}/core_metadata.json`;
    const state = this.layouts()[url];
    if (state === undefined && !this.pending.has(url)) {
      this.pending.add(url);
      void this.loadLayout(url);
    }
    return state;
  }

  get(depot: string | undefined, view: ImageView): ImageState {
    if (!depot) return null;
    const url = `${BASE_URL}${depot}/${FILE_BY_VIEW[view]}`;
    const state = this.loaded()[url];
    if (state === undefined && !this.pending.has(url)) {
      this.pending.add(url);
      void this.load(url);
    }
    return state;
  }

  private async loadLayout(url: string): Promise<void> {
    let result: ButtonLayout | null = null;
    try {
      result = parseButtonLayout((await (await this.fetchCached(url)).json()) as CoreMetadata);
    } catch (e) {
      console.warn('open-mouse: posições dos botões indisponíveis', url, e);
    }
    this.pending.delete(url);
    this.layouts.update((all) => ({ ...all, [url]: result }));
  }

  /** Baixa uma vez e guarda no Cache Storage; depois funciona offline. */
  private async fetchCached(url: string): Promise<Response> {
    const cache = await caches.open(CACHE_NAME);
    const hit = await cache.match(url);
    if (hit) return hit;
    const response = await fetch(url, { mode: 'cors' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    await cache.put(url, response.clone());
    return response;
  }

  private async load(url: string): Promise<void> {
    let result: string | null = null;
    try {
      result = URL.createObjectURL(await (await this.fetchCached(url)).blob());
    } catch (e) {
      console.warn('open-mouse: imagem do produto indisponível', url, e);
    }
    this.pending.delete(url);
    this.loaded.update((all) => ({ ...all, [url]: result }));
  }
}

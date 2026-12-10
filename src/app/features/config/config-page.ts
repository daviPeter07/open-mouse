import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { DeviceImages, ImageView } from '../../core/assets/device-images';
import { CapabilityId, capabilitiesOf } from '../../core/mouse/capabilities';
import { HidService } from '../../core/hid/hid.service';
import { MousePreferences } from '../../core/mouse/mouse-preferences';
import { MouseSession } from '../../core/mouse/mouse-session';
import { MouseStore, PageId } from '../../core/mouse/mouse-store';
import { AppHeader } from '../../shared/app-header';
import { CONNECTION_ICON, CONNECTION_LABEL } from '../../shared/connection';
import { DeviceImage } from '../../shared/device-image';
import { Icon } from '../../shared/icon';
import { Spinner } from '../../shared/spinner';
import type { ViewerPart } from '../viewer/mouse-scene';
import { MouseViewer } from '../viewer/mouse-viewer';
import { ButtonList, NumberedButton, RemapRequest } from './button-list';
import { SettingRow } from './setting-row';

/** Vista da foto que mostra melhor cada aba: lateral para botões e rodas, traseira para conexão. */
const VIEW_BY_PAGE: Partial<Record<PageId, ImageView>> = {
  buttons: 'side',
  scroll: 'side',
  connection: 'back',
};

/** Parte destacada no 3D genérico, usado quando o mouse não tem foto. */
const PART_BY_PAGE: Partial<Record<PageId, ViewerPart>> = {
  buttons: 'buttons',
  scroll: 'wheel',
  sensor: 'sensor',
};

@Component({
  selector: 'app-config-page',
  imports: [RouterLink, AppHeader, ButtonList, DeviceImage, Icon, MouseViewer, SettingRow, Spinner],
  templateUrl: './config-page.html',
  styleUrl: './config-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfigPage {
  private readonly hid = inject(HidService);
  private readonly router = inject(Router);
  protected readonly store = inject(MouseStore);
  protected readonly session = inject(MouseSession);
  private readonly preferences = inject(MousePreferences);
  private readonly images = inject(DeviceImages);

  protected readonly connectionIcon = CONNECTION_ICON;
  protected readonly connectionLabel = CONNECTION_LABEL;

  /** Vem da rota /mouse/:id. */
  readonly id = input.required<string>();

  protected readonly state = this.session.current;
  protected readonly view = computed<ImageView>(() => {
    const page = this.store.page();
    return (page && VIEW_BY_PAGE[page]) ?? 'front';
  });
  protected readonly part = computed<ViewerPart>(() => {
    const page = this.store.page();
    return (page && PART_BY_PAGE[page]) ?? null;
  });
  protected readonly hasThumbWheel = computed(
    () => this.store.selected()?.model.capabilities.includes('thumbWheel') ?? false,
  );

  protected readonly battery = computed(() => {
    const b = this.state()?.snapshot?.settings.battery;
    return b?.kind === 'info' ? b.value : null;
  });

  protected readonly buttons = computed(() =>
    this.store.page() === 'buttons' ? (this.state()?.snapshot?.buttons ?? []) : [],
  );

  /** Configurações da aba aberta. A lista de botões substitui o resumo "Remapear botões". */
  protected readonly items = computed(() => {
    const mouse = this.store.selected();
    const page = this.store.page();
    if (!mouse || !page) return [];
    const all = capabilitiesOf(mouse.model.capabilities, page);
    return this.buttons().length ? all.filter((c) => c.id !== 'buttonRemap') : all;
  });

  /** Posições dos botões sobre a foto lateral, só quando a foto já carregou. */
  private readonly layout = computed(() => {
    const depot = this.store.selected()?.model.imageDepot;
    if (this.store.page() !== 'buttons' || typeof this.images.get(depot, 'side') !== 'string') {
      return null;
    }
    return this.images.buttonLayout(depot) ?? null;
  });

  /** Botões numerados na ordem dos marcadores da foto; os sem marcador vêm depois. */
  protected readonly numbered = computed<NumberedButton[]>(() => {
    const buttons = this.buttons();
    const order = (this.layout()?.markers ?? [])
      .map((m) => m.buttonId)
      .filter((id) => buttons.some((b) => b.id === id));
    const numberOf = new Map(order.map((id, i) => [id, i + 1]));
    return [...buttons]
      .sort((a, b) => (numberOf.get(a.id) ?? 99) - (numberOf.get(b.id) ?? 99))
      .map((b) => ({ ...b, number: numberOf.get(b.id) }));
  });

  protected readonly markers = computed(() => {
    const layout = this.layout();
    if (!layout) return null;
    const numbers = new Map(this.numbered().map((b) => [b.id, b]));
    const markers = layout.markers.flatMap((m) => {
      const button = numbers.get(m.buttonId);
      return button?.number ? [{ ...m, number: button.number, name: button.name }] : [];
    });
    return markers.length ? { aspect: layout.aspect, markers } : null;
  });

  /** Botão em destaque, ligando o marcador na foto à linha da lista. */
  protected readonly hovered = signal<number | null>(null);

  constructor() {
    effect(() => this.store.select(this.id()));
    // Mouse desconectado: volta para a tela inicial.
    effect(() => {
      if (this.hid.ready() && !this.hid.mice().some((m) => m.id === this.id())) {
        void this.router.navigate(['/']);
      }
    });
  }

  protected remap(request: RemapRequest): void {
    void this.session.remapButton(request.buttonId, request.actionId);
  }

  /** Clicar no marcador leva ao seletor de função daquele botão. */
  protected focusButton(buttonId: number): void {
    document.getElementById(`button-${buttonId}`)?.focus();
  }

  protected settingOf(id: CapabilityId) {
    return this.state()?.snapshot?.settings[id];
  }

  protected levelsFor(id: CapabilityId): number[] | undefined {
    const s = this.settingOf(id);
    const mouse = this.store.selected();
    if (s?.kind !== 'range' || !s.levels || !mouse) return undefined;
    return this.preferences.levelsOf(mouse.model.id, id, s);
  }

  protected saveLevels(id: CapabilityId, levels: number[]): void {
    const mouse = this.store.selected();
    if (mouse) this.preferences.setLevels(mouse.model.id, id, levels);
  }
}

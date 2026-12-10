import { Injectable, computed, inject, signal } from '@angular/core';
import { ConnectedMouse } from '../hid/hid.models';
import { HidService } from '../hid/hid.service';
import { SECTIONS, SectionId, capabilitiesOf } from './capabilities';

export type PageId = SectionId;

export interface NavItem {
  id: PageId;
  label: string;
}

@Injectable({ providedIn: 'root' })
export class MouseStore {
  private readonly hid = inject(HidService);
  private readonly pickedId = signal<string | null>(null);
  private readonly requestedPage = signal<PageId | null>(null);

  readonly mice = this.hid.mice;

  readonly selected = computed<ConnectedMouse | null>(() => {
    const all = this.mice();
    return all.find((m) => m.id === this.pickedId()) ?? all[0] ?? null;
  });

  /** Só as seções que o modelo selecionado realmente tem. */
  readonly nav = computed<NavItem[]>(() => {
    const mouse = this.selected();
    if (!mouse) return [];
    const sections = SECTIONS.filter(
      (s) => capabilitiesOf(mouse.model.capabilities, s.id).length > 0,
    ).map((s) => ({ id: s.id, label: s.label }));
    return sections;
  });

  /** A aba aberta. Se a pedida não existir neste mouse, abre a primeira. */
  readonly page = computed<PageId | null>(() => {
    const wanted = this.requestedPage();
    const nav = this.nav();
    return nav.some((n) => n.id === wanted) ? wanted : (nav[0]?.id ?? null);
  });

  select(id: string): void {
    this.pickedId.set(id);
  }

  go(page: PageId): void {
    this.requestedPage.set(page);
  }
}

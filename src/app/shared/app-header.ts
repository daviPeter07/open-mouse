import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { HidService } from '../core/hid/hid.service';
import { Icon } from './icon';
import { Pet } from './pet';
import { ThemeToggle } from './theme-toggle';

/** Cabeçalho único, igual em todas as telas. */
@Component({
  selector: 'app-header',
  imports: [RouterLink, Icon, Pet, ThemeToggle],
  template: `
    <header class="bar">
      <div class="left">
        <a class="brand" routerLink="/" aria-label="open-mouse, ir para o início">
          <app-pet [size]="32" />
          @if (showName()) {
            <span>open-mouse</span>
          }
        </a>
      </div>

      <div class="actions">
        <app-theme-toggle />
        @if (hid.mice().length) {
          <button type="button" class="add" (click)="connect()">
            <app-icon name="plus" [size]="18" />
            Adicionar mouse
          </button>
        }
      </div>
    </header>
  `,
  styles: `
    :host {
      position: sticky;
      top: 0;
      z-index: 10;
      display: block;
    }
    .bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      height: var(--header-height);
      padding: 0 clamp(1rem, 3vw, 2rem);
      border-bottom: 1px solid var(--line);
      background: var(--paper);
    }
    .left,
    .actions {
      display: flex;
      align-items: center;
      gap: 0.75rem;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      color: var(--ink);
      font-size: 1.1rem;
      font-weight: 760;
      letter-spacing: -0.02em;
      text-decoration: none;
    }
    .add {
      display: inline-flex;
      align-items: center;
      gap: 0.4rem;
      height: 38px;
      padding: 0 1rem;
      border: 0;
      border-radius: 10px;
      background: var(--accent);
      color: #fff;
      font: inherit;
      font-weight: 650;
      cursor: pointer;
    }
    .add:hover {
      filter: brightness(1.1);
    }
    @media (max-width: 560px) {
      .brand span,
      .add {
        display: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppHeader {
  private readonly router = inject(Router);
  protected readonly hid = inject(HidService);

  readonly showName = input(true);

  protected async connect(): Promise<void> {
    const id = await this.hid.request();
    if (id) void this.router.navigate(['/mouse', id]);
  }
}

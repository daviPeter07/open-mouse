import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Indicador de carregamento padrão. */
@Component({
  selector: 'app-spinner',
  template: `
    <span class="ring" aria-hidden="true"></span>
    @if (label()) {
      <span class="label">{{ label() }}</span>
    }
  `,
  host: { role: 'status', '[attr.aria-label]': 'label() || "Carregando"' },
  styles: `
    :host {
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      gap: 0.75rem;
      color: var(--ink-2);
    }
    .ring {
      width: var(--spinner-size, 36px);
      height: var(--spinner-size, 36px);
      border: 3px solid var(--line);
      border-top-color: var(--accent);
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
    }
    @keyframes spin {
      to {
        transform: rotate(360deg);
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .ring {
        animation-duration: 2s;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Spinner {
  readonly label = input('');
}

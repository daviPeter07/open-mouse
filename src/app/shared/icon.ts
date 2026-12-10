import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type IconName =
  'plus' | 'bluetooth' | 'dongle' | 'usb' | 'sun' | 'moon' | 'back' | 'battery';

/** Ícones de traço, 24×24, herdam a cor do texto. */
@Component({
  selector: 'app-icon',
  template: `
    <svg
      [attr.width]="size()"
      [attr.height]="size()"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      @switch (name()) {
        @case ('plus') {
          <path d="M12 5v14M5 12h14" />
        }
        @case ('bluetooth') {
          <path d="m7 7 10 10-5 5V2l5 5L7 17" />
        }
        @case ('dongle') {
          <path d="M9 2h6v5H9zM7 7h10v9a5 5 0 0 1-10 0z" />
        }
        @case ('usb') {
          <path d="M12 2v14M8 6l4-4 4 4M7 12v2a5 5 0 0 0 10 0v-2M12 16v6" />
        }
        @case ('sun') {
          <circle cx="12" cy="12" r="4" />
          <path
            d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
          />
        }
        @case ('moon') {
          <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
        }
        @case ('back') {
          <path d="m15 18-6-6 6-6" />
        }
        @case ('battery') {
          <rect x="2" y="7" width="17" height="10" rx="2" />
          <path d="M22 11v2" />
        }
      }
    </svg>
  `,
  styles: ':host { display: inline-flex; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Icon {
  readonly name = input.required<IconName>();
  readonly size = input(20);
}

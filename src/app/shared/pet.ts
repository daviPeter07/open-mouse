import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** O mascote do open-mouse: um ratinho. Também é o ícone do site. */
@Component({
  selector: 'app-pet',
  template: `
    <svg [attr.width]="size()" [attr.height]="size()" viewBox="0 0 64 64" aria-hidden="true">
      <g stroke="var(--pet-line)" stroke-width="2.2" stroke-linejoin="round">
        <circle cx="16" cy="20" r="12" fill="var(--pet-fur)" />
        <circle cx="48" cy="20" r="12" fill="var(--pet-fur)" />
        <circle cx="16" cy="20" r="6.5" fill="var(--pet-ear)" stroke="none" />
        <circle cx="48" cy="20" r="6.5" fill="var(--pet-ear)" stroke="none" />
        <path
          d="M32 18c11.5 0 20 8.2 20 18.5C52 48 43 56 32 56s-20-8-20-19.5C12 26.2 20.5 18 32 18Z"
          fill="var(--pet-fur)"
        />
      </g>
      <circle cx="24.5" cy="36" r="3" fill="var(--pet-line)" />
      <circle cx="39.5" cy="36" r="3" fill="var(--pet-line)" />
      <circle cx="25.6" cy="34.9" r="1" fill="#fff" />
      <circle cx="40.6" cy="34.9" r="1" fill="#fff" />
      <ellipse cx="20" cy="43" rx="3.2" ry="2" fill="var(--pet-ear)" opacity="0.7" />
      <ellipse cx="44" cy="43" rx="3.2" ry="2" fill="var(--pet-ear)" opacity="0.7" />
      <ellipse cx="32" cy="44" rx="3" ry="2.2" fill="var(--pet-nose)" />
      <path
        d="M27 45.5 17 44M27 47.5 18 49.5M37 45.5 47 44M37 47.5 46 49.5"
        stroke="var(--pet-line)"
        stroke-width="1.2"
        stroke-linecap="round"
        opacity="0.55"
      />
    </svg>
  `,
  styles: ':host { display: inline-flex; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Pet {
  readonly size = input(48);
}

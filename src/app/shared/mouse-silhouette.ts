import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Desenho genérico de um mouse visto de cima, usado nos cartões. */
@Component({
  selector: 'app-mouse-silhouette',
  template: `
    <svg viewBox="0 0 80 120" aria-hidden="true">
      <path
        d="M40 6C20 6 8 22 8 46v28c0 24 14 40 32 40s32-16 32-40V46C72 22 60 6 40 6Z"
        fill="var(--device)"
        stroke="var(--device-edge)"
        stroke-width="2"
      />
      <path d="M40 6v38M9 46h62" stroke="var(--device-edge)" stroke-width="2" fill="none" />
      <rect x="35" y="16" width="10" height="20" rx="5" fill="var(--device-edge)" />
    </svg>
  `,
  styles: ':host { display: block; } svg { width: 100%; height: 100%; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MouseSilhouette {}

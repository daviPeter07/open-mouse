import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  computed,
  contentChild,
  inject,
  input,
} from '@angular/core';
import { DeviceImages, ImageView } from '../core/assets/device-images';
import { Spinner } from './spinner';

/**
 * Mostra a foto do produto. Se não existir foto para o modelo,
 * mostra o <ng-template> filho (o desenho ou o 3D genérico). Por ser template,
 * ele só é criado quando realmente precisa aparecer.
 */
@Component({
  selector: 'app-device-image',
  imports: [NgTemplateOutlet, Spinner],
  template: `
    @switch (state()) {
      @case (undefined) {
        <app-spinner />
      }
      @case (null) {
        <ng-container [ngTemplateOutlet]="fallback() ?? null" />
      }
      @default {
        <img [src]="state()" [alt]="alt()" draggable="false" />
      }
    }
  `,
  styles: `
    /* O tamanho vem de quem usa o componente; a imagem nunca passa disso. */
    :host {
      position: relative;
      display: grid;
      place-items: center;
    }
    img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: contain;
      user-select: none;
      animation: appear 0.25s ease-out;
    }
    @keyframes appear {
      from {
        opacity: 0;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      img {
        animation: none;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DeviceImage {
  private readonly images = inject(DeviceImages);

  readonly depot = input<string | undefined>();
  readonly view = input<ImageView>('front');
  readonly alt = input('');
  protected readonly fallback = contentChild(TemplateRef);

  protected readonly state = computed(() => this.images.get(this.depot(), this.view()));
}

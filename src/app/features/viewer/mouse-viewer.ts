import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ThemeService } from '../../core/theme.service';
import type { MouseSceneHandle, ViewerPart } from './mouse-scene';

@Component({
  selector: 'app-mouse-viewer',
  template: `
    <canvas #canvas role="img" [attr.aria-label]="label()"></canvas>
    @if (failed()) {
      <p>Não foi possível mostrar o mouse neste navegador.</p>
    }
  `,
  styles: `
    :host {
      position: relative;
      display: block;
    }
    canvas {
      display: block;
      width: 100%;
      aspect-ratio: 1;
    }
    p {
      margin: 0;
      text-align: center;
      color: var(--ink-2);
      font-size: 0.85rem;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MouseViewer {
  private readonly theme = inject(ThemeService);
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private scene: MouseSceneHandle | null = null;

  readonly highlight = input<ViewerPart>(null);
  readonly thumbWheel = input(false);
  readonly label = input('Imagem 3D do mouse');
  protected readonly failed = signal(false);

  constructor() {
    afterNextRender(() => void this.init());
    effect(() => this.scene?.update(this.highlight(), this.theme.theme()));
    inject(DestroyRef).onDestroy(() => this.scene?.dispose());
  }

  private async init(): Promise<void> {
    try {
      const { createMouseScene } = await import('./mouse-scene');
      this.scene = createMouseScene(this.canvas().nativeElement, {
        thumbWheel: this.thumbWheel(),
      });
      this.scene.update(this.highlight(), this.theme.theme());
    } catch {
      this.failed.set(true);
    }
  }
}

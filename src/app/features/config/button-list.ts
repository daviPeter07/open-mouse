import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { ButtonInfo } from '../../core/drivers/model';
import { Spinner } from '../../shared/spinner';

/** Botão com o número do marcador na foto, quando a foto tem posições. */
export type NumberedButton = ButtonInfo & { number?: number };

export interface RemapRequest {
  buttonId: number;
  actionId: number;
}

/**
 * Lista de botões do mouse com a função de cada um. Funciona para qualquer marca:
 * só depende das funções que o driver diz que cada botão aceita.
 */
@Component({
  selector: 'app-button-list',
  imports: [Spinner],
  templateUrl: './button-list.html',
  styleUrl: './button-list.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ButtonList {
  readonly buttons = input.required<NumberedButton[]>();
  readonly hovered = input<number | null>(null);
  readonly remapping = input<Record<number, boolean> | undefined>();
  readonly failed = input<Record<number, string> | undefined>();
  readonly hover = output<number | null>();
  readonly remap = output<RemapRequest>();

  protected choose(button: ButtonInfo, event: Event): void {
    const actionId = Number((event.target as HTMLSelectElement).value);
    if (actionId !== button.action) this.remap.emit({ buttonId: button.id, actionId });
  }
}

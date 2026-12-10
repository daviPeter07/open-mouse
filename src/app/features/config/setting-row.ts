import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { Setting, SettingValue } from '../../core/drivers/model';
import { CapabilityInfo } from '../../core/mouse/capabilities';
import { Spinner } from '../../shared/spinner';
import { LevelPicker } from './level-picker';

/**
 * Uma linha de configuração. Sabe desenhar qualquer tipo de controle genérico,
 * sem saber de que marca é o mouse. Só fica editável quando o driver sabe gravar.
 */
@Component({
  selector: 'app-setting-row',
  imports: [LevelPicker, Spinner],
  templateUrl: './setting-row.html',
  styleUrl: './setting-row.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.readonly]': '!setting()?.writable',
    '[class.stacked]': 'usesLevels()',
  },
})
export class SettingRow {
  readonly info = input.required<CapabilityInfo>();
  readonly setting = input<Setting | undefined>();
  readonly saving = input(false);
  readonly error = input<string | undefined>();
  /** Níveis da pessoa, para faixas que pedem escolha por níveis. */
  readonly levels = input<number[]>();
  readonly changed = output<SettingValue>();
  readonly levelsChange = output<number[]>();

  protected readonly label = computed(() => this.setting()?.label ?? this.info().label);
  protected readonly locked = computed(() => !this.setting()?.writable || this.saving());

  protected readonly range = computed(() => {
    const s = this.setting();
    return s?.kind === 'range' ? s : null;
  });
  protected readonly toggle = computed(() => {
    const s = this.setting();
    return s?.kind === 'toggle' ? s : null;
  });
  protected readonly choice = computed(() => {
    const s = this.setting();
    return s?.kind === 'choice' ? s : null;
  });
  /** Níveis ocupam a largura toda, centralizados embaixo do título. */
  protected readonly usesLevels = computed(() => !!this.range()?.levels && !!this.levels());

  protected readonly text = computed(() => {
    const s = this.setting();
    return s?.kind === 'info' ? s.value : null;
  });

  /** Valor do controle deslizante enquanto a pessoa arrasta; volta ao do mouse quando ele confirma. */
  protected readonly draft = linkedSignal(() => this.range()?.value ?? 0);

  protected slide(event: Event): void {
    this.draft.set(Number((event.target as HTMLInputElement).value));
  }

  /** Só grava ao soltar, para não mandar um comando a cada pixel arrastado. */
  protected commitRange(): void {
    if (this.draft() !== this.range()?.value) this.changed.emit(this.draft());
  }

  protected flip(): void {
    const t = this.toggle();
    if (t && !this.locked()) this.changed.emit(!t.value);
  }

  protected pick(value: string): void {
    if (value !== this.choice()?.value && !this.locked()) this.changed.emit(value);
  }
}

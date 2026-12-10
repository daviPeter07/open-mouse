import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  linkedSignal,
  output,
  signal,
} from '@angular/core';
import { RangeSetting } from '../../core/drivers/model';
import { MAX_LEVELS, normalizeLevels } from '../../core/mouse/mouse-preferences';
import { Icon } from '../../shared/icon';

/** Intervalo mínimo entre comandos enquanto a barra é arrastada. */
export const LIVE_INTERVAL_MS = 120;

/**
 * Níveis fixos, como os estágios de DPI de um mouse gamer. Cada nível é uma barra
 * com o valor embaixo. Marcar o rádio escolhe o nível; mexer na barra escolhe esse
 * nível e aplica no mouse enquanto arrasta, com comandos espaçados.
 */
@Component({
  selector: 'app-level-picker',
  imports: [Icon],
  templateUrl: './level-picker.html',
  styleUrl: './level-picker.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LevelPicker {
  readonly setting = input.required<RangeSetting>();
  readonly levels = input.required<number[]>();
  /** Travado só quando o mouse não aceita gravação; gravando não trava, para o arraste seguir. */
  readonly locked = input(false);
  /** Uma gravação está em andamento: valores que chegam agora não viram níveis. */
  readonly saving = input(false);
  readonly labelledBy = input<string>();
  readonly picked = output<number>();
  readonly levelsChange = output<number[]>();

  protected readonly max = MAX_LEVELS;

  /** Barra sendo arrastada agora. Enquanto isso, a lista na tela fica parada. */
  private readonly dragging = signal<number | null>(null);
  private lastSentAt = 0;
  private lastSent: number | null = null;
  /**
   * Último valor pedido ao mouse. Enquanto a gravação não termina, ele vale como o
   * atual: confirmações antigas que ainda chegam não podem virar cards nem mudar a marcação.
   */
  private readonly target = signal<number | null>(null);

  protected readonly current = computed(() => {
    const target = this.target();
    return target !== null && this.saving() ? target : this.setting().value;
  });

  /**
   * Níveis na tela. Se o mouse está num valor fora deles (como o padrão de fábrica),
   * esse valor entra na lista já marcado, para a pessoa ver onde o mouse está.
   */
  protected readonly shown = computed(() => {
    const levels = this.levels();
    const current = this.current();
    return levels.includes(current) ? levels : [...levels, current].sort((a, b) => a - b);
  });

  /** Valores na tela. Durante o arraste ignora o que o mouse confirma, para a barra não pular. */
  protected readonly draft = linkedSignal<number[], number[]>({
    source: this.shown,
    computation: (shown, previous) =>
      previous && this.dragging() !== null ? previous.value : [...shown],
  });

  protected readonly active = computed(() => {
    const dragging = this.dragging();
    return dragging ?? this.shown().indexOf(this.current());
  });

  constructor() {
    // Valor do mouse fora dos níveis vira um nível, se couber. Assim ele não some
    // quando a pessoa escolhe outro, e os cards não pulam de lugar.
    effect(() => {
      const shown = this.shown();
      if (this.dragging() !== null || this.saving()) return;
      if (shown.length !== this.levels().length && shown.length <= MAX_LEVELS) {
        this.save(shown);
      }
    });
  }

  protected pick(index: number): void {
    const level = this.shown()[index];
    if (!this.locked() && level !== undefined && level !== this.current()) {
      this.target.set(level);
      this.picked.emit(level);
    }
  }

  protected slide(index: number, event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    if (this.dragging() === null) {
      this.dragging.set(index);
      this.lastSent = null;
      this.lastSentAt = 0;
    }
    this.draft.update((d) => d.map((v, i) => (i === index ? value : v)));

    const now = Date.now();
    if (now - this.lastSentAt >= LIVE_INTERVAL_MS) this.send(value, now);
  }

  /** Ao soltar: manda o valor final e salva os níveis. */
  protected commit(index: number): void {
    // Lê antes de encerrar o arraste: ao encerrar, a lista na tela volta a seguir os níveis salvos.
    const levels = this.draft();
    const value = levels[index];
    if (value !== this.lastSent && value !== this.current()) this.send(value, Date.now());
    this.save(levels);
    this.dragging.set(null);
  }

  /** Valor digitado: encaixa no passo e na faixa, salva, escolhe o nível e aplica. */
  protected type(index: number, event: Event): void {
    const field = event.target as HTMLInputElement;
    const typed = Number(field.value);
    if (field.value.trim() === '' || !Number.isFinite(typed)) {
      field.value = String(this.draft()[index]);
      return;
    }
    const level = normalizeLevels([typed], this.setting())[0];
    // Mostra o valor arredondado mesmo que a lista não mude (ex.: 812 vira 800).
    field.value = String(level);
    this.save(this.draft().map((v, i) => (i === index ? level : v)));
    if (level !== this.current()) {
      this.target.set(level);
      this.picked.emit(level);
    }
  }

  protected blur(event: Event): void {
    (event.target as HTMLInputElement).blur();
  }

  protected add(): void {
    const { max, min } = this.setting();
    const last = this.draft().at(-1) ?? min;
    this.save([...this.draft(), Math.min(max, last * 2)]);
  }

  protected remove(index: number): void {
    if (this.isActive(index)) return;
    this.save(this.draft().filter((_, i) => i !== index));
  }

  protected isActive(index: number): boolean {
    return this.active() === index;
  }

  private send(value: number, now: number): void {
    this.lastSent = value;
    this.lastSentAt = now;
    const level = normalizeLevels([value], this.setting())[0];
    this.target.set(level);
    this.picked.emit(level);
  }

  private save(levels: number[]): void {
    const normalized = normalizeLevels(levels, this.setting());
    if (normalized.length) this.levelsChange.emit(normalized);
  }
}

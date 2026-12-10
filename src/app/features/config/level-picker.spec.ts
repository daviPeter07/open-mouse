import { TestBed } from '@angular/core/testing';
import { RangeSetting } from '../../core/drivers/model';
import { LevelPicker } from './level-picker';

const dpi = (value: number): RangeSetting => ({
  kind: 'range',
  value,
  min: 200,
  max: 8000,
  step: 50,
  unit: 'DPI',
  writable: true,
  levels: true,
});

function setup(value: number, levels = [800, 1600]) {
  const fixture = TestBed.createComponent(LevelPicker);
  fixture.componentRef.setInput('setting', dpi(value));
  fixture.componentRef.setInput('levels', levels);
  const picked: number[] = [];
  const saved: number[][] = [];
  fixture.componentInstance.picked.subscribe((v) => picked.push(v));
  fixture.componentInstance.levelsChange.subscribe((v) => saved.push(v));
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const all = <T extends Element>(selector: string) => Array.from(el.querySelectorAll<T>(selector));
  return { fixture, el, picked, saved, all };
}

function drag(fixture: { detectChanges(): void }, bar: HTMLInputElement, value: number) {
  bar.value = String(value);
  bar.dispatchEvent(new Event('input'));
  fixture.detectChanges();
  bar.dispatchEvent(new Event('change'));
}

describe('LevelPicker', () => {
  it('marca o nível atual no rádio e troca com um clique', () => {
    const { all, picked } = setup(800);
    const [low, high] = all<HTMLInputElement>('input[type=radio]');
    expect(low.checked).toBe(true);
    expect(high.checked).toBe(false);
    low.click();
    high.click();
    expect(picked).toEqual([1600]);
  });

  it('mostra o valor atual do mouse marcado, mesmo fora dos níveis', () => {
    const { all } = setup(1000);
    const values = all<HTMLInputElement>('.value input').map((e) => e.value);
    expect(values).toEqual(['800', '1000', '1600']);
    expect(all<HTMLInputElement>('input[type=radio]')[1].checked).toBe(true);
  });

  it('guarda o valor do mouse como nível quando ainda cabe', () => {
    expect(setup(1000).saved).toEqual([[800, 1000, 1600]]);
    expect(setup(1000, [400, 800, 1600, 3200, 6400]).saved).toEqual([]);
  });

  it('não deixa remover o nível em uso', () => {
    const { all } = setup(800);
    const [active, other] = all<HTMLButtonElement>('.remove');
    expect(active.disabled).toBe(true);
    expect(other.disabled).toBe(false);
  });

  it('mexer na barra escolhe o nível e aplica no mouse na hora', () => {
    const { fixture, all, picked } = setup(800);
    const [, high] = all<HTMLInputElement>('input[type=range]');
    high.value = '2000';
    high.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(picked).toEqual([2000]);
    expect(all<HTMLInputElement>('input[type=radio]')[1].checked).toBe(true);
  });

  it('espaça os comandos durante o arraste e manda o valor final ao soltar', () => {
    vi.useFakeTimers();
    try {
      const { fixture, all, picked, saved } = setup(800);
      const [low] = all<HTMLInputElement>('input[type=range]');
      for (const v of [850, 900, 950, 1000]) {
        low.value = String(v);
        low.dispatchEvent(new Event('input'));
        fixture.detectChanges();
      }
      expect(picked).toEqual([850]);
      low.dispatchEvent(new Event('change'));
      expect(picked).toEqual([850, 1000]);
      expect(saved.at(-1)).toEqual([1000, 1600]);
    } finally {
      vi.useRealTimers();
    }
  });

  it('a barra não pula quando o mouse confirma no meio do arraste', () => {
    const { fixture, all } = setup(800);
    const [low] = all<HTMLInputElement>('input[type=range]');
    low.value = '1200';
    low.dispatchEvent(new Event('input'));
    fixture.componentRef.setInput('setting', {
      ...fixture.componentInstance.setting(),
      value: 1000,
    });
    fixture.detectChanges();
    expect(all<HTMLInputElement>('.value input').map((e) => e.value)).toEqual(['1200', '1600']);
  });

  it('adiciona e remove níveis direto, com no máximo 5 e no mínimo 1', () => {
    const { all, saved } = setup(800);
    all<HTMLButtonElement>('.add')[0].click();
    all<HTMLButtonElement>('.remove')[1].click();
    expect(saved).toEqual([[800, 1600, 3200], [800]]);

    expect(setup(800, [400, 800, 1600, 3200, 6400]).all('.add')).toHaveLength(0);
    expect(setup(800, [800]).all<HTMLButtonElement>('.remove')[0].disabled).toBe(true);
  });

  it('digitar no número ajusta o nível, arredonda, escolhe e aplica', () => {
    const { all, picked, saved } = setup(800);
    const [, high] = all<HTMLInputElement>('.value input');
    high.value = '2012';
    high.dispatchEvent(new Event('change'));
    expect(high.value).toBe('2000');
    expect(saved.at(-1)).toEqual([800, 2000]);
    expect(picked).toEqual([2000]);
  });

  it('digitar algo inválido volta ao valor anterior sem gravar', () => {
    const { all, picked, saved } = setup(800);
    const [low] = all<HTMLInputElement>('.value input');
    low.value = '';
    low.dispatchEvent(new Event('change'));
    expect(low.value).toBe('800');
    expect(picked).toEqual([]);
    expect(saved).toEqual([]);
  });
});

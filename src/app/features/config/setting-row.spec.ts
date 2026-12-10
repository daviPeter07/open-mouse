import { TestBed } from '@angular/core/testing';
import { Setting } from '../../core/drivers/model';
import { CAPABILITIES } from '../../core/mouse/capabilities';
import { SettingRow } from './setting-row';

function render(setting: Setting | undefined): HTMLElement {
  const fixture = TestBed.createComponent(SettingRow);
  fixture.componentRef.setInput('info', CAPABILITIES.dpi);
  fixture.componentRef.setInput('setting', setting);
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('SettingRow', () => {
  it('desenha um controle deslizante com valor e unidade', () => {
    const el = render({ kind: 'range', value: 1600, min: 200, max: 8000, step: 50, unit: 'DPI' });
    const slider = el.querySelector('input[type=range]') as HTMLInputElement;
    expect(slider.disabled).toBe(true);
    expect(slider.value).toBe('1600');
    expect(el.querySelector('output')?.textContent?.trim()).toBe('1600 DPI');
  });

  it('desenha liga e desliga', () => {
    const el = render({ kind: 'toggle', value: true });
    expect(el.querySelector('[role=switch]')?.getAttribute('aria-checked')).toBe('true');
    expect(el.textContent).toContain('Ligado');
  });

  it('desenha escolha entre opções com a atual marcada', () => {
    const el = render({
      kind: 'choice',
      value: 'free',
      options: [
        { value: 'ratchet', label: 'Com passos' },
        { value: 'free', label: 'Livre' },
      ],
    });
    const checked = el.querySelector('[role=radio][aria-checked=true]');
    expect(checked?.textContent?.trim()).toBe('Livre');
  });

  it('mostra "Em breve" quando o driver ainda não lê a configuração', () => {
    expect(render(undefined).textContent).toContain('Em breve');
  });
});

describe('SettingRow gravando', () => {
  function setup(setting: Setting) {
    const fixture = TestBed.createComponent(SettingRow);
    fixture.componentRef.setInput('info', CAPABILITIES.wheelInvert);
    fixture.componentRef.setInput('setting', setting);
    const emitted: unknown[] = [];
    fixture.componentInstance.changed.subscribe((v) => emitted.push(v));
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement, emitted };
  }

  it('liga e desliga quando o driver sabe gravar', () => {
    const { el, emitted } = setup({ kind: 'toggle', value: false, writable: true });
    (el.querySelector('[role=switch]') as HTMLButtonElement).click();
    expect(emitted).toEqual([true]);
  });

  it('fica travado quando o driver não sabe gravar', () => {
    const { el } = setup({ kind: 'toggle', value: false });
    expect((el.querySelector('[role=switch]') as HTMLButtonElement).disabled).toBe(true);
  });

  it('não emite ao escolher a opção que já está marcada', () => {
    const { el, emitted } = setup({
      kind: 'choice',
      value: 'free',
      writable: true,
      options: [
        { value: 'ratchet', label: 'Com passos' },
        { value: 'free', label: 'Livre' },
      ],
    });
    const [ratchet, free] = Array.from(el.querySelectorAll<HTMLButtonElement>('[role=radio]'));
    free.click();
    ratchet.click();
    expect(emitted).toEqual(['ratchet']);
  });

  it('grava o DPI só ao soltar o controle', () => {
    const { fixture, el, emitted } = setup({
      kind: 'range',
      value: 1000,
      min: 200,
      max: 8000,
      step: 50,
      writable: true,
    });
    const slider = el.querySelector('input[type=range]') as HTMLInputElement;
    slider.value = '1600';
    slider.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(emitted).toEqual([]);
    expect(el.querySelector('output')?.textContent).toContain('1600');
    slider.dispatchEvent(new Event('change'));
    expect(emitted).toEqual([1600]);
  });

  it('mostra o aviso quando o mouse recusa', () => {
    const { fixture, el } = setup({ kind: 'toggle', value: false, writable: true });
    fixture.componentRef.setInput('error', 'HID++: argumento inválido');
    fixture.detectChanges();
    expect(el.querySelector('[role=alert]')).not.toBeNull();
  });
});

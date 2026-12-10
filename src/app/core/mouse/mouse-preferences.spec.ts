import { TestBed } from '@angular/core/testing';
import { MousePreferences, normalizeLevels } from './mouse-preferences';

const range = { min: 200, max: 8000, step: 50 };

describe('normalizeLevels', () => {
  it('arredonda no passo, limita à faixa, ordena e tira repetidos', () => {
    expect(normalizeLevels([1610, 790, 800, 99999, 10], range)).toEqual([200, 800, 1600, 8000]);
  });

  it('nunca passa de 5 níveis', () => {
    expect(normalizeLevels([400, 800, 1200, 1600, 2000, 2400], range)).toHaveLength(5);
  });
});

describe('MousePreferences', () => {
  beforeEach(() => localStorage.clear());

  it('lembra níveis e valores por modelo, mesmo depois de recarregar', () => {
    TestBed.inject(MousePreferences).setLevels('mx', 'dpi', [800, 1600]);
    TestBed.inject(MousePreferences).remember('mx', 'dpi', 1600);

    TestBed.resetTestingModule();
    const fresh = TestBed.inject(MousePreferences);
    expect(fresh.levelsOf('mx', 'dpi', range)).toEqual([800, 1600]);
    expect(fresh.valuesOf('mx')).toEqual({ dpi: 1600 });
    expect(fresh.valuesOf('outro')).toEqual({});
  });
});

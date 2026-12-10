import {
  parseBattery,
  parseControlInfo,
  parseDpi,
  parseDpiList,
  parseHiResWheelInverted,
  parseMapping,
  remapTargets,
} from './parsers';
import { snapToRange } from './connection';

// Respostas reais do MX Master 3S capturadas no log (parâmetros após os 3 bytes de cabeçalho).
const bytes = (hex: string) => Uint8Array.from(hex.split(' ').map((h) => parseInt(h, 16)));

describe('parseControlInfo', () => {
  it('lê o botão esquerdo como fixo', () => {
    const c = parseControlInfo(bytes('00 50 00 38 01 00 01 01 04 00 00 00 00 00 00 00'));
    expect(c).toEqual({
      cid: 0x50,
      name: 'Botão esquerdo',
      reprogrammable: false,
      divertable: false,
      virtual: false,
      group: 1,
      groupMask: 1,
    });
  });

  it('lê o botão de gestos como reprogramável e divertível', () => {
    const c = parseControlInfo(bytes('00 C3 00 A9 31 00 02 03 05 00 00 00 00 00 00 00'));
    expect(c.name).toBe('Botão de gestos');
    expect(c.reprogrammable).toBe(true);
    expect(c.divertable).toBe(true);
  });
});

describe('parsers simples', () => {
  it('bateria descarregando', () => {
    expect(parseBattery(bytes('4B 04 00 00'))).toEqual({ percent: 75, state: 'discharging' });
  });

  it('bateria carregando', () => {
    expect(parseBattery(bytes('32 04 01 00')).state).toBe('charging');
  });

  it('DPI vem depois do índice do sensor', () => {
    expect(parseDpi(bytes('00 04 00 0C 80'))).toBe(1024);
  });

  it('roda invertida pelo bit 2', () => {
    expect(parseHiResWheelInverted(bytes('04 00'))).toBe(true);
    expect(parseHiResWheelInverted(bytes('02 00'))).toBe(false);
  });
});

describe('parseDpiList', () => {
  it('lê faixa com passo: 200 até 8000 de 50 em 50', () => {
    // 200, marcador de passo 50 (0xE032), 8000, fim
    expect(parseDpiList(bytes('00 C8 E0 32 1F 40 00 00'))).toEqual({
      min: 200,
      max: 8000,
      step: 50,
    });
  });

  it('lê lista de valores soltos', () => {
    expect(parseDpiList(bytes('01 90 03 20 06 40 00 00'))).toEqual({
      min: 400,
      max: 1600,
      step: 400,
    });
  });

  it('devolve null para lista vazia', () => {
    expect(parseDpiList(bytes('00 00'))).toBeNull();
  });
});

describe('snapToRange', () => {
  const range = { min: 200, max: 8000, step: 50 };
  it('encaixa no passo e na faixa', () => {
    expect(snapToRange(1612, range)).toBe(1600);
    expect(snapToRange(50, range)).toBe(200);
    expect(snapToRange(99999, range)).toBe(8000);
  });
});

describe('troca de botões', () => {
  const control = (cid: number, group: number, groupMask: number) => ({
    cid,
    name: '',
    reprogrammable: groupMask !== 0,
    divertable: false,
    virtual: false,
    group,
    groupMask,
  });
  const left = control(0x50, 1, 0);
  const right = control(0x51, 1, 0);
  const back = control(0x53, 2, 0x03);
  const forward = control(0x56, 2, 0x03);
  const gesture = control(0xc3, 3, 0x02);
  const all = [left, right, back, forward, gesture];

  it('alvos: ele mesmo e os controles dos grupos da máscara', () => {
    expect(remapTargets(back, all)).toEqual([0x53, 0x50, 0x51, 0x56]);
    expect(remapTargets(gesture, all)).toEqual([0xc3, 0x53, 0x56]);
  });

  it('sem máscara não há troca', () => {
    expect(remapTargets(left, all)).toEqual([]);
  });

  it('lê para onde o controle aponta, 0 sendo ele mesmo', () => {
    expect(parseMapping(bytes('00 53 00 00 00'))).toBe(0x53);
    expect(parseMapping(bytes('00 53 00 00 52'))).toBe(0x52);
  });
});

/** IDs de features do HID++ 2.0. Fontes: Logitech cpg-docs (IRoot) e Solaar (demais). */
export const Feature = {
  Root: 0x0000,
  FeatureSet: 0x0001,
  UnifiedBattery: 0x1004,
  ReprogControlsV4: 0x1b04,
  SmartShift: 0x2110,
  SmartShiftEnhanced: 0x2111,
  HiResWheel: 0x2121,
  AdjustableDpi: 0x2201,
  ThumbWheel: 0x2150,
  ChangeHost: 0x1814,
} as const;

/** Features que o driver tenta localizar. As demais só aparecem na lista de diagnóstico. */
export const WANTED_FEATURES: readonly number[] = [
  Feature.UnifiedBattery,
  Feature.ReprogControlsV4,
  Feature.SmartShift,
  Feature.SmartShiftEnhanced,
  Feature.HiResWheel,
  Feature.AdjustableDpi,
  Feature.ThumbWheel,
  Feature.ChangeHost,
];

/** Códigos de erro do HID++ 2.0 (Solaar, hidpp20_constants.py). */
export const ERROR_TEXT: Record<number, string> = {
  0x01: 'desconhecido',
  0x02: 'argumento inválido',
  0x03: 'fora do intervalo',
  0x04: 'erro de hardware',
  0x05: 'erro Logitech',
  0x06: 'índice de feature inválido',
  0x07: 'função inválida',
  0x08: 'ocupado',
  0x09: 'não suportado',
};

/** Nomes de controles (CIDs) de botões, como no Solaar. */
/** Nome de cada controle quando ele aparece como função (o que o botão passa a fazer). */
export const ACTION_NAMES: Record<number, string> = {
  0x50: 'Clique esquerdo',
  0x51: 'Clique direito',
  0x52: 'Clique do meio',
  0x53: 'Voltar',
  0x56: 'Avançar',
  0xc3: 'Gestos',
  0xc4: 'Trocar modo da roda',
};

export const CONTROL_NAMES: Record<number, string> = {
  0x50: 'Botão esquerdo',
  0x51: 'Botão direito',
  0x52: 'Botão do meio',
  0x53: 'Voltar',
  0x56: 'Avançar',
  0xc3: 'Botão de gestos',
  0xc4: 'Botão da roda (SmartShift)',
  0xd7: 'Gesto virtual',
};

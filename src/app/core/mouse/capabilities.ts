/**
 * Tudo o que um mouse costuma deixar configurar. Cada modelo do catálogo declara
 * quais destas capacidades ele tem. A interface é montada a partir disso.
 */

export type SectionId = 'sensor' | 'buttons' | 'scroll' | 'lighting' | 'connection' | 'profiles';

export type CapabilityId =
  | 'dpi'
  | 'pollingRate'
  | 'liftOff'
  | 'debounce'
  | 'angleSnapping'
  | 'motionSync'
  | 'buttonRemap'
  | 'macros'
  | 'dpiShift'
  | 'gestures'
  | 'wheelMode'
  | 'wheelSpeed'
  | 'wheelInvert'
  | 'thumbWheel'
  | 'lightingColor'
  | 'lightingEffect'
  | 'battery'
  | 'sleepTimeout'
  | 'easySwitch'
  | 'onboardProfiles';

export interface CapabilityInfo {
  id: CapabilityId;
  section: SectionId;
  label: string;
  description: string;
}

export interface SectionInfo {
  id: SectionId;
  label: string;
  summary: string;
}

export const SECTIONS: readonly SectionInfo[] = [
  { id: 'sensor', label: 'Sensor', summary: 'Como o ponteiro responde ao movimento da mão.' },
  { id: 'buttons', label: 'Botões', summary: 'O que cada botão faz.' },
  { id: 'scroll', label: 'Rolagem', summary: 'Comportamento e velocidade das rodas.' },
  { id: 'lighting', label: 'Iluminação', summary: 'Cor e efeitos de luz do mouse.' },
  { id: 'connection', label: 'Energia e conexão', summary: 'Bateria, economia e troca de host.' },
  { id: 'profiles', label: 'Perfis', summary: 'Configurações guardadas dentro do mouse.' },
];

export const CAPABILITIES: Record<CapabilityId, CapabilityInfo> = {
  dpi: {
    id: 'dpi',
    section: 'sensor',
    label: 'Resolução (DPI)',
    description: 'Sensibilidade do ponteiro. Muitos mouses guardam vários estágios para alternar.',
  },
  pollingRate: {
    id: 'pollingRate',
    section: 'sensor',
    label: 'Taxa de polling',
    description: 'Quantas vezes por segundo o mouse reporta a posição, de 125 Hz até 8000 Hz.',
  },
  liftOff: {
    id: 'liftOff',
    section: 'sensor',
    label: 'Distância de levantamento',
    description: 'Altura em que o sensor para de rastrear quando você ergue o mouse.',
  },
  debounce: {
    id: 'debounce',
    section: 'sensor',
    label: 'Debounce dos botões',
    description: 'Tempo mínimo entre dois cliques, para evitar cliques duplicados.',
  },
  angleSnapping: {
    id: 'angleSnapping',
    section: 'sensor',
    label: 'Correção de ângulo',
    description: 'Endireita traços quase retos. Costuma ser desligada em jogos.',
  },
  motionSync: {
    id: 'motionSync',
    section: 'sensor',
    label: 'Motion sync',
    description: 'Sincroniza a leitura do sensor com a taxa de polling.',
  },
  buttonRemap: {
    id: 'buttonRemap',
    section: 'buttons',
    label: 'Remapear botões',
    description: 'Troca a função de cada botão: clique, atalho, mídia ou tecla.',
  },
  macros: {
    id: 'macros',
    section: 'buttons',
    label: 'Macros',
    description: 'Sequências de teclas ou cliques disparadas por um botão.',
  },
  dpiShift: {
    id: 'dpiShift',
    section: 'buttons',
    label: 'DPI temporário',
    description: 'Muda o DPI enquanto um botão está pressionado, útil para precisão.',
  },
  gestures: {
    id: 'gestures',
    section: 'buttons',
    label: 'Gestos',
    description: 'Ações diferentes ao segurar um botão e mover o mouse para um lado.',
  },
  wheelMode: {
    id: 'wheelMode',
    section: 'scroll',
    label: 'Modo da roda',
    description: 'Roda com passos (ratchet) ou livre, e o ponto em que ela troca sozinha.',
  },
  wheelSpeed: {
    id: 'wheelSpeed',
    section: 'scroll',
    label: 'Velocidade da roda',
    description:
      'Quantas linhas a página anda por passo da roda, incluindo a rolagem de alta resolução.',
  },
  wheelInvert: {
    id: 'wheelInvert',
    section: 'scroll',
    label: 'Inverter direção',
    description: 'Troca o sentido da rolagem, como na rolagem natural.',
  },
  thumbWheel: {
    id: 'thumbWheel',
    section: 'scroll',
    label: 'Roda lateral',
    description: 'Velocidade, direção e função da segunda roda, feita para o polegar.',
  },
  lightingColor: {
    id: 'lightingColor',
    section: 'lighting',
    label: 'Cor',
    description: 'Cor da iluminação, quando o mouse tem LED configurável.',
  },
  lightingEffect: {
    id: 'lightingEffect',
    section: 'lighting',
    label: 'Efeito e brilho',
    description: 'Fixo, respirando ou ciclo de cores, com ajuste de brilho.',
  },
  battery: {
    id: 'battery',
    section: 'connection',
    label: 'Bateria',
    description: 'Nível de carga e se o mouse está carregando.',
  },
  sleepTimeout: {
    id: 'sleepTimeout',
    section: 'connection',
    label: 'Economia de energia',
    description: 'Tempo parado até o mouse dormir.',
  },
  easySwitch: {
    id: 'easySwitch',
    section: 'connection',
    label: 'Troca de computador',
    description: 'Alterna entre computadores pareados no mesmo mouse.',
  },
  onboardProfiles: {
    id: 'onboardProfiles',
    section: 'profiles',
    label: 'Perfis na memória do mouse',
    description: 'Guarda DPI, botões e luz no próprio mouse, para levar a outro computador.',
  },
};

export function capabilitiesOf(ids: readonly CapabilityId[], section: SectionId): CapabilityInfo[] {
  return ids.map((id) => CAPABILITIES[id]).filter((c) => c.section === section);
}

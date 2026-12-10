import {
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  TubeGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';
import type { Theme } from '../../core/theme.service';

/**
 * Mouse 3D genérico feito com geometria simples, sem arquivo de modelo.
 * Este módulo só é carregado na tela de configuração, então o three.js
 * não pesa na abertura do site.
 */

export type ViewerPart = 'buttons' | 'wheel' | 'sensor' | null;

export interface MouseSceneOptions {
  thumbWheel: boolean;
}

export interface MouseSceneHandle {
  update(part: ViewerPart, theme: Theme): void;
  dispose(): void;
}

const HALF_WIDTH = 0.62;
const HEIGHT = 0.5;
const BUTTON_SPLIT_Z = 0.2;

const PALETTE: Record<Theme, { shell: string; edge: string; accent: string }> = {
  light: { shell: '#30343d', edge: '#0d0f13', accent: '#2f3bff' },
  dark: { shell: '#4a505c', edge: '#14161b', accent: '#6d8bff' },
};

/** Mais alto atrás, mais baixo na frente, como um mouse de verdade. */
const slope = (z: number) => 1 - 0.28 * z;

/** Altura da superfície do casco num ponto (x, z) da base. */
function surfaceY(x: number, z: number): number {
  const inside = 1 - z * z - (x / HALF_WIDTH) ** 2;
  return inside <= 0 ? 0 : HEIGHT * Math.sqrt(inside) * slope(z);
}

function shellGeometry(): SphereGeometry {
  const geo = new SphereGeometry(1, 72, 36, 0, Math.PI * 2, 0, Math.PI / 2);
  const pos = geo.attributes['position'];
  for (let i = 0; i < pos.count; i++) {
    const z = pos.getZ(i);
    pos.setXYZ(i, pos.getX(i) * HALF_WIDTH, pos.getY(i) * HEIGHT * slope(z), z);
  }
  geo.computeVertexNormals();
  geo.setAttribute('color', new Float32BufferAttribute(new Float32Array(pos.count * 3), 3));
  return geo;
}

function seam(points: Vector3[], radius: number): TubeGeometry {
  return new TubeGeometry(new CatmullRomCurve3(points), 48, radius, 6, false);
}

export function createMouseScene(
  canvas: HTMLCanvasElement,
  options: MouseSceneOptions,
): MouseSceneHandle {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(-2.1, 2.3, 2.9);
  camera.lookAt(0, 0.12, 0.05);

  scene.add(new HemisphereLight(0xffffff, 0x3a3f4a, 1.8));
  const key = new DirectionalLight(0xffffff, 2.2);
  key.position.set(-2, 5, 3);
  scene.add(key);

  const model = new Group();
  scene.add(model);

  // Casco, pintado por vértice para destacar a área de cada seção.
  const shellGeo = shellGeometry();
  const shellMat = new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.5,
    metalness: 0.05,
  });
  model.add(new Mesh(shellGeo, shellMat));

  // Base.
  const baseGeo = new CircleGeometry(1, 64);
  baseGeo.rotateX(Math.PI / 2);
  baseGeo.scale(HALF_WIDTH, 1, 1);
  const baseMat = new MeshStandardMaterial({ roughness: 0.8 });
  model.add(new Mesh(baseGeo, baseMat));

  // Divisões dos botões.
  const edgeMat = new MeshStandardMaterial({ roughness: 0.6 });
  const centerLine: Vector3[] = [];
  for (let z = BUTTON_SPLIT_Z; z <= 0.985; z += 0.04) {
    centerLine.push(new Vector3(0, surfaceY(0, z) + 0.004, z));
  }
  const crossLine: Vector3[] = [];
  const reach = HALF_WIDTH * Math.sqrt(1 - BUTTON_SPLIT_Z ** 2) * 0.92;
  for (let x = -reach; x <= reach + 1e-6; x += reach / 12) {
    crossLine.push(new Vector3(x, surfaceY(x, BUTTON_SPLIT_Z) + 0.004, BUTTON_SPLIT_Z));
  }
  const seams = [seam(centerLine, 0.009), seam(crossLine, 0.009)];
  seams.forEach((g) => model.add(new Mesh(g, edgeMat)));

  // Rodas.
  const wheelMat = new MeshStandardMaterial({ roughness: 0.35, metalness: 0.3 });
  const wheelGeo = new CylinderGeometry(0.12, 0.12, 0.075, 32);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheel = new Mesh(wheelGeo, wheelMat);
  wheel.position.set(0, surfaceY(0, 0.5) - 0.03, 0.5);
  model.add(wheel);

  const thumbGeo = new CylinderGeometry(0.075, 0.075, 0.05, 28);
  thumbGeo.rotateZ(Math.PI / 2 - 0.35);
  const thumb = new Mesh(thumbGeo, wheelMat);
  thumb.position.set(-HALF_WIDTH * 0.93, 0.2, 0.05);
  thumb.visible = options.thumbWheel;
  model.add(thumb);

  // Pintura por seção.
  const colors = shellGeo.attributes['color'];
  const positions = shellGeo.attributes['position'];
  const paint = (part: ViewerPart, theme: Theme) => {
    const p = PALETTE[theme];
    const shell = new Color(p.shell);
    const accent = new Color(p.accent);
    for (let i = 0; i < positions.count; i++) {
      const inButtons = positions.getZ(i) > BUTTON_SPLIT_Z;
      const c = part === 'buttons' && inButtons ? accent : shell;
      colors.setXYZ(i, c.r, c.g, c.b);
    }
    colors.needsUpdate = true;
    edgeMat.color.set(p.edge);
    baseMat.color.set(part === 'sensor' ? p.accent : p.edge);
    wheelMat.color.set(part === 'wheel' ? p.accent : p.edge);
  };

  // Imagem parada: só desenha de novo quando algo muda (cor, tema ou tamanho).
  const draw = () => renderer.render(scene, camera);

  const resize = () => {
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    draw();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  return {
    update: (part, theme) => {
      paint(part, theme);
      draw();
    },
    dispose: () => {
      observer.disconnect();
      [shellGeo, baseGeo, wheelGeo, thumbGeo, ...seams].forEach((g) => g.dispose());
      [shellMat, baseMat, edgeMat, wheelMat].forEach((m) => m.dispose());
      renderer.dispose();
    },
  };
}

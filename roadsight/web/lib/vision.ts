/**
 * Couche de vision. Le modèle IA se branche ici sans toucher à l'interface.
 *
 * Contrat : un détecteur reçoit une image (canvas), renvoie des boîtes normalisées (0..1).
 * - `demoDetector` : génère des détections fictives pour la démonstration (aucun modèle).
 * - Intégration future : créer un détecteur ONNX (onnxruntime-web, WebGPU/WASM) qui implémente
 *   `Detector`, puis le passer à `LiveSession` à la place de `demoDetector`.
 */
import { CLASSES, type Classe, type Gravite } from './domain';

export interface Detection2D {
  classe: Classe;
  score: number;
  gravite: Gravite;
  /** Coordonnées normalisées du cadre (0 à 1) par rapport à l'image. */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Detector {
  readonly name: string;
  /** Analyse une image et renvoie les détections de cette image. */
  detect(frame: HTMLCanvasElement): Promise<Detection2D[]>;
}

const gravityFor = (score: number): Gravite => (score > 0.85 ? 'elevee' : score > 0.7 ? 'moyenne' : 'faible');

/** Détecteur de démonstration : ignore l'image et produit des détections plausibles. */
export const demoDetector: Detector = {
  name: 'demo',
  async detect() {
    if (Math.random() < 0.45) return [];
    const classe = CLASSES[Math.floor(Math.random() * CLASSES.length)];
    const score = 0.55 + Math.random() * 0.42;
    const w = 0.12 + Math.random() * 0.12;
    const h = 0.08 + Math.random() * 0.08;
    return [{
      classe,
      score,
      gravite: gravityFor(score),
      x: 0.15 + Math.random() * (0.7 - w),
      y: 0.45 + Math.random() * (0.4 - h),
      w,
      h,
    }];
  },
};

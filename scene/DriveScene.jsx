// Couche voiture posee sur la carte.
//
// Fond transparent : le sol, les routes et le decor viennent de MapLibre en
// dessous. Cette couche ne contient que la voiture, deux lumieres et une
// ombre de contact — c'est l'ombre qui la POSE sur la carte au lieu de la
// laisser flotter.
//
// BUDGET TELEPHONE. Une app de conduite tourne 40 minutes ecran allume :
// chaque milliwatt compte. D'ou trois choix explicites :
//   - aucune shadow map : une vraie ombre portee obligerait a re-rendre la
//     scene depuis la lumiere a chaque image. Remplacee par une ombre de
//     contact degradee, generee une fois : un seul quad texture.
//   - rendu a la demande : on ne dessine que lorsque quelque chose bouge.
//     Voiture stabilisee = zero image calculee, au lieu de 60 par seconde.
//   - geometrie minimale : environ 500 sommets au total, deux lumieres.
import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "./r3f";
import { Car } from "./Car";

// Radians par g. Volontairement discret : au-dela, la voiture fait jouet.
const AMPLI = { tangage: 0.16, roulis: 0.20 };
const LISSAGE = 0.12;      // inertie : la caisse ne claque pas d'une image a l'autre
const ROULIS_SIGNE = 1;    // a confirmer sur un vrai trajet : inverser si la caisse penche a l'envers
const SEUIL_REPOS = 0.0006; // en dessous, on considere la caisse immobile et on arrete de rendre

// Ombre de contact : degrade radial genere en memoire (pas de canvas DOM,
// donc identique sur iPhone et sur web).
function useOmbreTexture() {
  return useMemo(() => {
    const N = 64;
    const px = new Uint8Array(N * N * 4);
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const dx = (x / (N - 1)) * 2 - 1;
        const dy = (y / (N - 1)) * 2 - 1;
        const d = Math.min(1, Math.hypot(dx, dy));
        const a = Math.pow(1 - d, 2.4);   // chute douce vers les bords
        const i = (y * N + x) * 4;
        px[i] = 0; px[i + 1] = 0; px[i + 2] = 0;
        px[i + 3] = Math.round(a * 150);
      }
    }
    const t = new THREE.DataTexture(px, N, N, THREE.RGBAFormat);
    t.needsUpdate = true;
    return t;
  }, []);
}

export function DriveScene({ live }) {
  const caisse = useRef();
  const ombre = useOmbreTexture();
  const { invalidate } = useThree();

  // Le moteur publie de nouvelles forces dix fois par seconde : on ne
  // redessine qu'a ce moment-la, pas en continu.
  useEffect(() => { invalidate(); }, [live?.gx, live?.gy, live?.stable, invalidate]);

  useFrame(() => {
    if (!caisse.current) return;
    // getLive() fournit, une fois l'axe calibre : gx = lateral, gy = -longitudinal.
    // gy > 0 correspond donc a un freinage.
    const gx = live?.gx || 0;
    const gy = live?.gy || 0;
    const stable = live?.stable !== false;
    // Telephone manipule : le moteur suspend le scoring, la caisse revient a plat.
    const tangageCible = stable ? -gy * AMPLI.tangage : 0;
    const roulisCible = stable ? ROULIS_SIGNE * gx * AMPLI.roulis : 0;
    const r = caisse.current.rotation;
    const ecart = Math.abs(tangageCible - r.x) + Math.abs(roulisCible - r.z);
    r.x += (tangageCible - r.x) * LISSAGE;
    r.z += (roulisCible - r.z) * LISSAGE;
    // Tant que la caisse converge, on demande l'image suivante. Une fois
    // stabilisee, on laisse le GPU au repos.
    if (ecart > SEUIL_REPOS) invalidate();
  });

  return (
    <>
      {/* Deux lumieres seulement. Le remplissage fort garde les faces a
          l'ombre BLANCHES plutot que grises — c'est lui qui decide si le
          monde est blanc ou sale. Aucune ne projette d'ombre. */}
      <hemisphereLight args={["#F4F6F8", "#E8EBEF", 2.4]} />
      <directionalLight position={[-8, 13, -5]} intensity={1.9} />

      {/* Ombre de contact : un seul quad, dessine sous la voiture. */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.012, 0.1]} renderOrder={-1}>
        <planeGeometry args={[7.2, 4.4]} />
        <meshBasicMaterial map={ombre} transparent depthWrite={false} opacity={0.5} />
      </mesh>

      <group ref={caisse}>
        <Car />
      </group>
    </>
  );
}

// La camera DOIT refleter l'inclinaison de MapLibre, sinon la voiture parait
// mal posee sur la carte. MapLibre mesure son "pitch" depuis la verticale :
// pitch 60 = axe de vue a 30 degres sous l'horizon, ce qui est la valeur de
// navigation habituelle.
export const PITCH_CARTE = 60;

// ECHELLE. La taille apparente de la voiture n'est pas un choix libre : une
// voiture fait 4,5 m, donc c'est le zoom de la carte qui la fixe. Ces valeurs
// visent une voiture a ~15 % de la hauteur d'ecran, dans le tiers bas ; elles
// seront accordees au zoom reel quand MapLibre sera branche.
const RECUL = 22;      // metres derriere la voiture
const HAUTEUR = 21;    // metres au-dessus de la route
const VISEE = 13;      // metres devant la voiture

export const CAMERA = { position: [0, HAUTEUR, RECUL], fov: 42, near: 0.5, far: 400 };
export const LOOK_AT = [0, 0.5, -VISEE];

// La voiture : profil lateral extrude sur la largeur.
// Aucun asset, aucune licence, aucun telechargement : la forme est du code,
// donc modifiable en quelques secondes pendant qu'on itere. Profil valide
// en prototype avant portage (proto/car.html).
import { useMemo } from "react";
import * as THREE from "three";

// Profil vu de cote, en metres : pare-chocs avant, capot, pare-brise, toit,
// lunette arriere, coffre. L'avant est en -x.
const PROFIL = [
  [-2.25, 0.32], [-2.22, 0.60], [-1.90, 0.76], [-0.90, 0.84], [-0.30, 1.36],
  [0.80, 1.40], [1.50, 0.94], [2.10, 0.90], [2.24, 0.62], [2.25, 0.32],
];
export const CAR = { longueur: 4.5, largeur: 1.68, hauteur: 1.40, rayonRoue: 0.34 };
const ROUES = [[-0.85, -1.40], [0.85, -1.40], [-0.85, 1.30], [0.85, 1.30]];

export function Car({ couleur = "#FFFFFF", couleurRoue = "#D6DADE" }) {
  const caisse = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(PROFIL[0][0], PROFIL[0][1]);
    for (let i = 1; i < PROFIL.length; i++) s.lineTo(PROFIL[i][0], PROFIL[i][1]);
    s.lineTo(PROFIL[0][0], PROFIL[0][1]);
    // Sans biseau : il produisait des pointes sur les angles vifs du profil,
    // et le facettage franc colle mieux a l'esthetique maquette.
    const g = new THREE.ExtrudeGeometry(s, { depth: CAR.largeur, bevelEnabled: false, curveSegments: 4 });
    g.translate(0, 0, -CAR.largeur / 2);
    g.rotateY(-Math.PI / 2); // l'avant pointe vers -z
    return g;
  }, []);

  const roue = useMemo(() => {
    const g = new THREE.CylinderGeometry(CAR.rayonRoue, CAR.rayonRoue, 0.24, 20);
    g.rotateZ(Math.PI / 2); // axe de rotation le long de x
    return g;
  }, []);

  return (
    <group>
      <mesh geometry={caisse} castShadow receiveShadow>
        <meshStandardMaterial color={couleur} roughness={0.62} metalness={0} />
      </mesh>
      {ROUES.map(([x, z], i) => (
        <mesh key={i} geometry={roue} position={[x, CAR.rayonRoue, z]} castShadow>
          <meshStandardMaterial color={couleurRoue} roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
}

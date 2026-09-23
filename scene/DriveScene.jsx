// Couche voiture posee sur la carte.
//
// Le fond est transparent : le sol, les routes et le decor viennent de
// MapLibre en dessous. Cette couche ne contient que la voiture, ses lumieres
// et un plan invisible qui recoit son ombre — c'est l'ombre qui la POSE sur
// la carte au lieu de la laisser flotter.
//
// La voiture penche avec les forces g que le moteur mesure deja : elle plonge
// au freinage, se cabre a l'acceleration, prend du roulis en virage. C'est le
// lien direct entre le scoring et l'image, et c'est precisement ce qu'une app
// sans representation ne peut pas faire.
import { useRef } from "react";
import { useFrame } from "./r3f";
import { Car } from "./Car";

// Radians par g. Volontairement discret : au-dela, la voiture fait jouet.
const AMPLI = { tangage: 0.16, roulis: 0.20 };
const LISSAGE = 0.12;          // inertie : la caisse ne claque pas d'une image a l'autre
const ROULIS_SIGNE = 1;        // a confirmer sur un vrai trajet : inverser si la caisse penche a l'envers

export function DriveScene({ live }) {
  const caisse = useRef();

  useFrame(() => {
    if (!caisse.current) return;
    // getLive() fournit, une fois l'axe calibre : gx = lateral, gy = -longitudinal.
    // gy > 0 correspond donc a un freinage.
    const gx = live?.gx || 0;
    const gy = live?.gy || 0;
    const stable = live?.stable !== false;
    // Telephone manipule : le moteur suspend le scoring, la caisse se remet a plat.
    const tangageCible = stable ? -gy * AMPLI.tangage : 0;
    const roulisCible = stable ? ROULIS_SIGNE * gx * AMPLI.roulis : 0;
    const r = caisse.current.rotation;
    r.x += (tangageCible - r.x) * LISSAGE;
    r.z += (roulisCible - r.z) * LISSAGE;
  });

  return (
    <>
      {/* Deux lumieres seulement. Le remplissage fort garde les faces a
          l'ombre BLANCHES plutot que grises — c'est lui qui decide si le
          monde est blanc ou sale. */}
      <hemisphereLight args={["#F4F6F8", "#E8EBEF", 2.4]} />
      <directionalLight
        position={[-8, 13, -5]}
        intensity={1.9}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-8}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-camera-bottom={-8}
        shadow-camera-near={1}
        shadow-camera-far={34}
        shadow-radius={8}
        shadow-bias={-0.0005}
      />

      {/* Invisible, ne rend que l'ombre : la voiture se pose sur la carte. */}
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[26, 26]} />
        <shadowMaterial opacity={0.16} />
      </mesh>

      <group ref={caisse}>
        <Car />
      </group>
    </>
  );
}

// La camera doit refleter l'inclinaison de MapLibre, sinon la voiture parait
// mal posee. MapLibre mesure son "pitch" depuis la verticale : pitch 58
// correspond a 32 degres au-dessus du sol.
export const PITCH_CARTE = 58;
const alpha = ((90 - PITCH_CARTE) * Math.PI) / 180;
const DIST = 12;
export const CAMERA = {
  position: [0, DIST * Math.sin(alpha), DIST * Math.cos(alpha)],
  fov: 40,
  near: 0.1,
  far: 120,
};
export const LOOK_AT = [0, 0.7, 0];

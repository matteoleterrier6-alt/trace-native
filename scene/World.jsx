// ============================================================
// TRACÉ — scène 3D partagée. Étape 1 : le socle.
//
// Ce fichier ne contient AUCUN import de plateforme : les éléments
// JSX (<mesh>, <planeGeometry>…) sont résolus par le réconciliateur
// R3F, identique sur web et natif. Seul CanvasHost diffère.
//
// Le problème central de cet univers : du blanc sur du blanc ne se
// voit pas. Toute la lisibilité tient à trois choses — une hiérarchie
// de valeurs stricte, l'ombre de contact qui POSE l'objet au sol, et
// le brouillard qui dissout l'horizon au lieu de le trancher.
// ============================================================

// Hiérarchie de valeurs. Trois marches, jamais plus.
// L'objet est le point le plus clair de l'image : c'est ce qui le fait
// dominer sans avoir besoin de couleur.
export const V = {
  ciel: "#F4F6F8", // fond + brouillard : le plus lointain
  sol: "#E8EBEF", // un cran plus sombre → l'horizon existe
  objet: "#FFFFFF", // le plus clair → il domine l'écran
};

// Caméra : focale longue (fov bas) = lecture « produit / cinéma ».
// Un fov large ferait immédiatement jeu vidéo.
export const CAMERA = { position: [0, 2.0, 10], fov: 40, near: 0.1, far: 200 };
export const LOOK_AT = [0, 1.0, 0];

// Proportions d'une berline réelle, en mètres (1 unité = 1 m).
const CAR = { l: 4.5, w: 1.8, h: 1.45 };

export function World() {
  return (
    <>
      <color attach="background" args={[V.ciel]} />
      {/* Le brouillard commence loin derrière l'objet pour ne pas le laver,
          et se ferme avant le bord du sol : la maquette n'a pas de fin visible. */}
      <fog attach="fog" args={[V.ciel, 22, 78]} />

      {/* Deux lumières, pas plus (contrainte perf téléphone).
          L'hémisphérique remplit les faces à l'ombre avec la couleur du ciel
          en haut et celle du sol en bas — variation subtile gratuite. */}
      {/* Remplissage volontairement fort. C'est LE réglage qui décide si le
          monde est blanc ou gris : trop faible, les faces à l'ombre virent au
          gris et l'objet cesse d'être blanc. Rapport clé/remplissage ≈ 0,8. */}
      <hemisphereLight args={[V.ciel, V.sol, 2.4]} />

      {/* La clé, haute et de trois quarts AVANT-gauche : la face arrière —
          celle qu'on voit — reste en demi-teinte et se détache du ciel blanc,
          pendant que l'ombre part vers la caméra, donc dans le cadre. */}
      <directionalLight
        position={[-8, 13, -5]}
        intensity={1.9}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-camera-near={1}
        shadow-camera-far={48}
        shadow-radius={10}
        shadow-bias={-0.0005}
      />

      {/* Le sol. Mat, sans texture : maquette d'architecte. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[400, 400]} />
        <meshStandardMaterial color={V.sol} roughness={0.95} metalness={0} />
      </mesh>

      {/* Placeholder aux proportions exactes d'une berline. Volontairement
          une boîte : l'étape 1 juge la lumière, pas la forme. Si le blanc
          ne respire pas ici, aucune carrosserie ne le sauvera. */}
      <mesh position={[0, CAR.h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[CAR.w, CAR.h, CAR.l]} />
        <meshStandardMaterial color={V.objet} roughness={0.72} metalness={0} />
      </mesh>
    </>
  );
}

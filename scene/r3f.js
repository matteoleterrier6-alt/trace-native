// Point d'entree R3F cote web. Metro choisit r3f.native.js sur iPhone.
// Sans cette indirection, tout composant utilisant useFrame devrait etre
// duplique par plateforme.
export { useFrame, useThree } from "@react-three/fiber";

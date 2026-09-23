import * as THREE from "../node_modules/three/build/three.module.js";
const PROFIL = [[-2.25,.32],[-2.22,.60],[-1.90,.76],[-0.90,.84],[-0.30,1.36],
                [0.80,1.40],[1.50,.94],[2.10,.90],[2.24,.62],[2.25,.32]];
const s = new THREE.Shape();
s.moveTo(PROFIL[0][0], PROFIL[0][1]);
for (let i=1;i<PROFIL.length;i++) s.lineTo(PROFIL[i][0], PROFIL[i][1]);
s.lineTo(PROFIL[0][0], PROFIL[0][1]);
const caisse = new THREE.ExtrudeGeometry(s,{depth:1.68,bevelEnabled:false,curveSegments:4});
const roue = new THREE.CylinderGeometry(.34,.34,.24,12);
const ombre = new THREE.PlaneGeometry(7.2,4.4);
const tri = g => (g.index ? g.index.count : g.attributes.position.count)/3;
const som = g => g.attributes.position.count;
const parts = [["caisse",caisse,1],["roues",roue,4],["ombre de contact",ombre,1]];
let T=0,S=0;
for (const [n,g,k] of parts){ T+=tri(g)*k; S+=som(g)*k; console.log(`${n.padEnd(18)} ${String(tri(g)*k).padStart(5)} triangles  ${String(som(g)*k).padStart(5)} sommets`); }
console.log("-".repeat(52));
console.log(`TOTAL SCENE        ${String(T).padStart(5)} triangles  ${String(S).padStart(5)} sommets`);
console.log(`Draw calls         6 (1 caisse + 4 roues + 1 ombre)`);
console.log(`Lumieres           2, aucune ombre portee calculee`);
console.log(`Texture            1 degrade 64x64 = ${(64*64*4/1024).toFixed(0)} Ko, generee une fois`);

// Serveur de capture pour l'itération visuelle.
// La page POSTe un dataURL, on l'écrit en PNG sur le disque.
// Lancer : node scripts/shotserver.mjs
import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const OUT = path.resolve("shots");
fs.mkdirSync(OUT, { recursive: true });

http
  .createServer((req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "*");
    if (req.method === "OPTIONS") return res.writeHead(204).end();
    if (req.method !== "POST") return res.writeHead(200).end("shotserver ok");
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      try {
        const name =
          (new URL(req.url, "http://x").searchParams.get("name") || "shot").replace(/[^\w.-]/g, "") + ".png";
        const b64 = body.replace(/^data:image\/\w+;base64,/, "");
        const file = path.join(OUT, name);
        fs.writeFileSync(file, Buffer.from(b64, "base64"));
        console.log("ecrit", file, fs.statSync(file).size, "octets");
        res.writeHead(200).end(name);
      } catch (e) {
        console.log("erreur", e.message);
        res.writeHead(500).end(e.message);
      }
    });
  })
  .listen(8099, () => console.log("shotserver sur http://localhost:8099"));

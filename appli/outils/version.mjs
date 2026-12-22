// Lancé automatiquement par wrangler : liste les fichiers de l'appli et change la version du cache quand l'un d'eux change.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const racine = new URL("../public/", import.meta.url), h = createHash("sha256");
const fichiers = readdirSync(racine, { recursive: true, withFileTypes: true }).filter(f => f.isFile() && f.name !== "sw.js" && !f.name.startsWith("."))
  .map(f => (f.parentPath + "/" + f.name).replaceAll("\\", "/").split("/public/").pop().replace(/^\/+/, "")).sort();
fichiers.forEach(f => h.update(f).update(readFileSync(new URL(f, racine))));
const sw = new URL("sw.js", racine), avant = readFileSync(sw, "utf8");
const apres = avant.replace(/^const VERSION = .*$/m, `const VERSION = "${h.digest("hex").slice(0, 12)}";`).replace(/^const FICHIERS = .*$/m, `const FICHIERS = ${JSON.stringify(["./", ...fichiers.filter(f => f !== "index.html")])};`);
if (apres !== avant) writeFileSync(sw, apres);

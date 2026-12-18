import {pruneUnusedBuildAssets} from './prune-unused-build-assets.mjs';
import "./build.mjs";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = path.join(root, "dist");
const files = [
  "index.html",
  "index.en.html",
  "language-loader.js",
  "game.en.js",
  "game-core.en.js",
  "style.css",
  "adventure.css",
  "android.css",
  "game-core.js",
  "game.js",
  "ket_an.jpg",
  "assets/ninja-hands.glb",
  "assets/ha-ly-lilac.glb",
  "assets/me-lien.glb",
  "assets/village-chief.glb",
  "assets/hero-sunburst.glb",
  "assets/crescent-leader.glb",
  "assets/crescent-officers.glb",
  "assets/village-ninja.glb",
  "assets/npc_nam-simple.vrm",
  "assets/npc_nu-simple.vrm",
  "THIRD_PARTY_NOTICES.md",
];

await fs.mkdir(path.join(output, "assets"), { recursive: true });
await Promise.all(files.map(file => fs.copyFile(path.join(root, file), path.join(output, file))));
await fs.cp(path.join(root,'assets','portraits'),path.join(output,'assets','portraits'),{recursive:true});
await fs.mkdir(path.join(output,'assets','ui'),{recursive:true});
await fs.copyFile(path.join(root,'assets','ui','attack-button.png'),path.join(output,'assets','ui','attack-button.png'));
await fs.cp(path.join(root,'assets','ui','spells'),path.join(output,'assets','ui','spells'),{recursive:true});
await fs.cp(path.join(root,'assets','music'),path.join(output,'assets','music'),{recursive:true,filter:source=>!path.extname(source)||source.endsWith('.wav')});
console.log(`Prepared ${files.length} static files for Vercel in dist/`);

await pruneUnusedBuildAssets(output);

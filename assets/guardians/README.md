# Cửu Ấn guardian models

Open `nine-guardians.blend` in Blender and move the timeline to a camera marker. These frames select viewpoints. The game runs the movement and attacks through `src/reference-guardian-animation.js`.

| Frame | GLB | Guardian | Details |
| --- | --- | --- | --- |
| 1 | nameless | Vô Danh Thú | Silver mane, branching gold antlers, hanging seals and double halo |
| 31 | water | Thủy Long | Whiskers, pearl, scales and tail fins on a wingless spine with 13 deformation bones |
| 61 | lightning | Lôi Thần Lang | Raised mane and paired lightning arcs |
| 91 | wind | Phong Ưng | Swept green flight feathers and a high crest |
| 121 | earth | Sơn Quy | Summit shrine, pines, amber crystals and waterfalls |
| 151 | wood | Thanh Lộc | Flowering antlers, pendants and a mantle of leaves |
| 181 | ice | Băng Hổ | Fangs, striped tail and crystalline shoulders |
| 211 | light | Kim Ưng | Arched gold wings, chest rays and solar disc |
| 241 | dark | U Minh Lang | Dark mask, teal eyes and six moving shadow ribbons |

Cửu Viêm Hồ lives in `fire.blend`. The earlier group studies remain in `first-five-guardians.blend` and `last-five-guardians.blend`. Each GLB has its own armature and skin weights and is exported at the origin.

## Rebuild

From the project root with Blender 5.2 on the path, run the following commands for the nine models.

```sh
blender -b --factory-startup --python-exit-code 1 -P tools/build-reference-guardians.py -- --remaining
node tools/build.mjs
node tools/preview-reference-guardians.cjs
node tools/preview-guardian-gallery.mjs
node tools/preview-guardian-gallery.mjs --later
```

Use `--fire` in place of `--remaining` for a fox-only build. The exporter merges the selected models into `reference-guardians.json` and `later-guardians.json`. Both offline bundles embed this indexed, quantized geometry.

Geometry ranges from 12,854 to 27,324 triangles. See `report.json` and `later-report.json` for draw counts, joint counts and GLB sizes.

## Validation

`npm run test:reference-guardians` checks indexed geometry, normalized normals, all ten exported armatures, asset budgets, head/mouth recoil, walking and attack animation, disposal, nine fox tails, and the absence of wings on Thủy Long. The preview tool captures front/back/three-quarter and action views in the game's Three.js renderer.

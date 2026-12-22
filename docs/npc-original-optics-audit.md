# Original NPC GLB optics audit

Source: original public/models GLBs, not generated NPC LODs. Active emissive means nonzero emissiveFactor and emissiveTexture.

| Model | Material | Texture index |
|---|---|---|
| GTO | Untitled039untitled4841Mtl | 4 |
| Impreza | Subarugrb0081Mtl | 5 |
| Altezza | Puncheffnuminnernalpha1alphaitapuncheffnuminnernal1Mtl | 10 |
| Vellfire | Mesh1_diff | 1 |
| Aristo | No active emissive material | — |

No explicitly named light/lamp/brake/tail nodes were found in these five originals. These material identities do not establish individual lamp coordinates: shared atlases require UV/texture inspection and geometry segmentation. Do not treat whole-material bounding boxes as lamp anchors. Transfer verified anchors through original node world transforms and NPC alignment/calibration transforms, then validate against generated LOD0. Aristo requires separate optical mask identification.

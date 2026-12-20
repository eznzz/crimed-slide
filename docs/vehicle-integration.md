# Nissan 240SX integration

Supplied GLB: glTF 2.0, 23,469,088 bytes. 178 nodes, 136 meshes, 43 materials, 36 textures. No animations or skins. Wheel groups: `wheel` (170) and `wheel2` (174), each with tire, brake disc and rim meshes. Do not assume four independent wheel pivots; inspect geometry before rigging. Preview scale of 4.5 m is provisional. Verify forward axis, wheel centers and ground clearance before physics integration.

Place the original file at `public/models/nissan-240sx.glb`. The preview currently falls back to a wireframe when missing.

## Актуальный стандарт
См. [стандарт подготовки автомобилей](vehicle-optimization-standard.md). Первоначальный preview scale и wireframe fallback выше относятся к раннему прототипу; текущая реализация использует калибровку колёсной базы и сообщает ошибку загрузки.

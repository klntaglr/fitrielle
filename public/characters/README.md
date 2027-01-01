# GLB character assets

Place one licensed, optimized glTF binary character at each path:

- `male.glb`
- `female.glb`

The renderer loads these lazily, caches the parsed asset by character type, scales it to the existing 3.1 unit figure height, and preserves its skeleton and morph targets. A model should be authored in a neutral standing pose facing +Z, with its feet at the ground plane, and include its own body, hair, and clothing meshes/materials. For BMI driven shape changes, provide authored morph targets with weights supported by your asset pipeline; the current application BMI shape controls remain on the fallback until those targets are mapped.

Do not add an asset until its source, commercial-use license, and redistribution terms are recorded here. No character GLBs are currently included, so the application continues to display the existing CC0 MakeHuman derived procedural fallback until suitable assets are supplied.

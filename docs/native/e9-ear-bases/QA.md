# E9 · Pinned ear bases

[Watch the striped-prop clip](E9.mp4)

The front and right three-quarter meshes pin the cutout across the skull overlap. Only the outside of the ear flexes during the lift. Each ear has its own control. Zero lift selects the original mesh and preserves the neutral rasterization. The clip uses the existing Dozlo cutouts and a temporary striped test prop.

The two-matte check replayed 68 frames in each view and measured each ear join. In the original rigid candidate, up to 74 front-right, 68 front-left, 65 three-quarter-right and 34 three-quarter-left pixels inside the test regions became clearly exposed. All four corrected joins measured zero clearly exposed pixels on every frame. The wider three-quarter-right measurement region detected up to three partially transparent pixels at the outer lower tuft. At native scale inspection placed all three on the moving outside silhouette, away from the join.

The six neutral head renders across both views and three pitches matched the original byte for byte. Both cold striped-prop replays matched all 136 source PNGs. Both Rive projects verified clean. The production test compared 324 PNGs with the saved main baseline and the accepted manifest. The 24 Dippa walk differences from the older accepted manifest were already present on main.

[Measurements by view, ear and frame](coverage.json)

# Guardian of the Sheikh — CSC-317 Final Project

A Saidi-themed real-time 3D action game built with **Three.js**, featuring dynamic third-person orbit/zoom camera controls, skeletal animation cloning (`SkeletonUtils`), multi-light shadows with `ACESFilmicToneMapping`, audio synchronization, and a custom GLSL `ShaderMaterial` heat aura.

## Controls
- **WASD**: Move hero (camera-relative)
- **Shift**: Sprint
- **Space**: Jump
- **Left Click**: Attack enemies
- **Right Drag / Middle Drag**: Orbit camera
- **Scroll Wheel**: Zoom camera
- **R**: Restart after game over

## Expected Repository Structure
- `index.html` — HUD, controls hint, start/game-over overlay, and ES module import map
- `main.js` — Scene setup, lighting, GLSL heat shader, asset loading, combat, animations, and camera rig
- `style.css` — Optional/legacy stylesheet (if kept in the repo)
- `README.md` — Project documentation and run instructions
- `models/` — `.glb` environment/character assets and `.fbx` Mixamo animations (`dessert sand.glb`, `flame.glb`, `pyramid.glb`, `home.glb`, `shiekh.glb`, `hero_idle.fbx`, `hero_run.fbx`, `hero_attack.fbx`, `evil.fbx`)
- `sounds/sheikh.mp3` — Background audio track

## How to Run
1. Clone or download the repository and make sure `models/` and `sounds/sheikh.mp3` are in their folders (not placed directly at the root).
2. Open the project folder in **VS Code** (or any terminal).
3. Start a local static server so ES modules and asset loaders work without CORS/file errors:
   - **VS Code Live Server**: Right-click `index.html` → *Open with Live Server*.
   - **Node**: `npx serve .`
   - **Python**: `python -m http.server 5500`
4. Open the displayed `localhost` URL in a modern browser (Chrome, Edge, or Firefox).
5. Click **Start Game**, and use the top-right audio button if autoplay is blocked.

## Graphics Techniques Implemented
- **Lighting & Tone Mapping**: `HemisphereLight`, `DirectionalLight` with `PCFSoftShadowMap`, dynamic `PointLight` near the fire, `FogExp2`, and `ACESFilmicToneMapping`.
- **Custom GLSL Shader**: `ShaderMaterial` (`heatShaderMat`) rendering an animated additive heat aura around the fire pit using `uTime` uniforms.
- **Camera System**: Third-person rig (`yaw`, `pitch`, `distance`) with smooth `lerp` interpolation, mouse drag orbit, and scroll zoom.
- **Animations & Instancing**: `GLTFLoader` and `FBXLoader`, bounding-box normalization (`Box3`), Mixamo track sanitization (`PropertyBinding` warning mitigation), and `SkeletonUtils.clone` for enemies.

## Submission Notes
- Report PDF naming convention: `CSC317_FinalReport_TeamName.pdf` (8–10 pages)
- Demo Video: 2–5 minutes (MP4 or unlisted YouTube / accessible Google Drive link)
- Team Contribution Sheet: Included as a table inside the report or as a separate file

# Guardian of the Sheikh — CSC-317 Final Project

A Saidi-themed real-time 3D action game built with **Three.js**, featuring dynamic third-person orbit/zoom camera controls, skeletal animation cloning (`SkeletonUtils`), lighting and shadows with `ACESFilmicToneMapping`, background audio synchronization, and a custom GLSL `ShaderMaterial` heat aura.

## Assets Download (Models & Animations)
Due to GitHub browser upload file-size limits, the 3D assets are hosted on Google Drive:
- **Drive Folder:** [Guardian of the Sheikh — Assets](https://drive.google.com/drive/folders/1HvFASmSqM1aXuDJI0AmnYCsakxFLGV7D)

### Setup After Downloading
1. Place all `.glb` and `.fbx` files inside `models/` (verify `evil.fbx` is present alongside `evil.glb` if required by your local build).
2. Place `sheikh.mp3` inside `sounds/sheikh.mp3`.
3. Confirm the Drive folder is set to **Anyone with the link → Viewer** before sharing.

## Controls
- **WASD**: Move hero (camera-relative)
- **Shift**: Sprint
- **Space**: Jump
- **Left Click**: Attack enemies
- **Right Drag / Middle Drag**: Orbit camera
- **Scroll Wheel**: Zoom camera
- **R**: Restart after game over

## Project Structure
- `index.html` — HUD, controls hint, start/game-over overlay, and ES module import map
- `main.js` — Scene setup, lighting, GLSL heat shader, asset loading, combat, animations, and camera rig
- `style.css` — Stylesheet (if retained in the repository)
- `README.md` — Project overview, asset link, and run instructions
- `models/` — Environment/character `.glb` assets and Mixamo `.fbx` animations
- `sounds/sheikh.mp3` — Background audio track

## How to Run Locally
1. Open the project folder in **VS Code** (or any terminal).
2. Start a local static server so ES modules and loaders work properly:
   - **VS Code Live Server**: Right-click `index.html` → *Open with Live Server*.
   - **Node**: `npx serve .`
   - **Python**: `python -m http.server 5500`
3. Open the `localhost` URL in a modern browser (Chrome, Edge, or Firefox).
4. Click **Start Game**, and use the top-right audio button if autoplay is blocked.

## Graphics Techniques Implemented
- **Lighting & Tone Mapping**: `HemisphereLight`, `DirectionalLight` with `PCFSoftShadowMap`, dynamic `PointLight` near the fire, `FogExp2`, and `ACESFilmicToneMapping`.
- **Custom GLSL Shader**: `ShaderMaterial` (`heatShaderMat`) rendering an animated additive heat aura around the fire pit via `uTime`.
- **Camera System**: Third-person rig (`yaw`, `pitch`, `distance`) with smooth `lerp` interpolation, drag orbit, and scroll zoom.
- **Asset Loading & Instancing**: `GLTFLoader` and `FBXLoader`, bounding-box normalization (`Box3`), Mixamo track sanitization, and `SkeletonUtils.clone` for enemies.

## Submission Deliverables
- **Report PDF**: `CSC317_FinalReport_TeamName.pdf` (8–10 pages)
- **Demo Video**: 2–5 minutes (MP4 or accessible link)
- **Repository**: Public GitHub repository + accessible Google Drive assets link
- **Team Contribution Sheet**: Included in the report or as a separate file

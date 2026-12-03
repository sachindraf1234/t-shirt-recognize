# BlankBuilder — 2D Sewing Pattern & Parametric 3D Apparel Studio

Interactive browser-based 2D sewing pattern editor and real-time Three.js 3D garment mockup studio.

## Features
- **2D Sewing Pattern Workspace**:
  - Toggle between **Outside (6 pieces)** and **Inside (9 pieces)** views
  - Dynamic `mm` / `cm` / `in` rulers, zoom/pan, fit-to-view, and toggleable dot grid
  - Interactive artwork layers (custom image upload, text, shapes) with drag & resize directly on pattern pieces
- **Live 3D Preview (Three.js)**:
  - Clean-room parametric 3D garment meshes (`T-Shirt Flat`, `Draped`, `On Body`, `Oversize`, `V-Neck`, `Women's`, `Polo`, `Short Sleeve Shirt`, `Long Sleeve Tee`, `Hoodie`, `Sport Jersey`)
  - Real-time UV texture synchronization from the 2D pattern pieces (front, back, left/right sleeves, neck rib, inside back neck)
  - Procedural knit micro-bump textures (`Cotton`, `Heavy Cotton`, `Interlock`, `Sport Knit`, `Piqué`, `Fleece / Terry`), fabric wrinkles, fold shadows (AO), solid & gradient colors, and garment washes
  - Studio HDRI lighting, leaf-shadow / window-blinds backdrop gobos, 3D hanger & woven neck label toggles, Front / Back / Side camera presets
- **Exports**:
  - `3D Studio Render (.png)`
  - `3D Garment Model (.glb)` via Three.js `GLTFExporter`
  - `Print Artwork (.png)` & `Sewing Pattern Sheet (.svg)`

## Development

```bash
npm install
npm run dev
```

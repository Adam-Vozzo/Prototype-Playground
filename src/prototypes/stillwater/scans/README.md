# Stillwater surface maps

The local game uses processed WebP maps under `game/marble/`, `game/pool/` and `game/oak/`. These are embedded in the lazy Stillwater chunk during a local build. The raw downloads and loose scan maps stay out of Git. Builds without the maps use the original procedural and painted materials.

| Surface | Megascans ID | Real-world coverage |
| --- | --- | --- |
| Bright desert sand | sjzkfega | 2 × 2 m |
| Marble walls | skcxcfhc | 1 × 1 m |
| Old swimming pool tiles | uekiacwew | 4 × 4 m |
| Strip bond oak parquet | tiimfapv | 2 × 2 m |

For each surface, the game uses a 1024 px BaseColor map with cavity or AO baked in, plus 512 px Normal and Roughness maps. Keep one resolution per folder. Images need filenames ending in BaseColor, Normal and Roughness before the extension. A NormalDX suffix selects DirectX orientation.

For local development only, folders named `marble/`, `pool/`, `oak/` and `metal/` directly under `scans/` override the corresponding set. These preview folders accept JPG, PNG and WebP maps and are excluded from production builds. Keep original downloads outside the repo.

The glass breach uses only the opacity silhouette of Concrete Crack (seznlkg). A greyscale edge mask in `game/crack/seznlkg_mask.webp` catches the light along the fracture. The procedural branches also work without this file.

## GitHub Pages

The archive retains the retired sand set for reproducibility. The game bundles only the 10 maps used by the current level. The main branch deployment restores the 13 optimized WebPs from `scripts/stillwater-materials.enc` before Vite runs. Only the restore step receives the GitHub Actions secret `STILLWATER_MATERIAL_KEY`. The encrypted pack protects the source repository. The browser still receives the game textures in its compiled JavaScript. Pull requests build with the fallback materials and require no secrets.

The `pack` command is for first-time setup only. Keep the source downloads and processed files backed up before replacing an archive or changing the repository secret.

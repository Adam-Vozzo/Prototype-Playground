# Underloom tools

- `shot.mjs`: take pictures of the game or drive it from a script without a GPU. The header comment lists the options.
- `look-sheet.mjs`: frames from every area with their light measured against the targets in the art research, and a sheet of every painted texture.
- One folder per modelled character: `paint.py` draws the 256 px atlas, `build.py` makes the GLB with Blender 5.3.

Blender runs as a Python module, so no app is needed:

```bash
python3 -m venv /tmp/blender && /tmp/blender/bin/pip install bpy==5.3.1 numpy pillow
```

```bash
/tmp/blender/bin/python tools/underloom/Ravel/build.py
```

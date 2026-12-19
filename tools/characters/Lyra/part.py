"""Quick export for inspecting individual assemblies without touching the library."""
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import atelier as a, bpy, importlib
part=sys.argv[sys.argv.index('--')+1]
a.reset()
importlib.import_module(part).build()
dest=a.ROOT/'characters.local/review/Lyra'/part
dest.mkdir(parents=True,exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(dest/'part.glb'),export_format='GLB',export_apply=True,export_animations=False)

# Zofia

[Design study](../../../tools/characters/Zofia/design.md) · [First clay silhouette](clay.jpg) · [Neutral](neutral.jpg) · [Idle](idle.jpg) · [Portrait](close.jpg) · [Gloves](gloves.jpg)

The clay sheet records the first unpainted study. It exposed open elbows, oversized hands and a low radio gesture. The painted sheets show the revised exported model through the runtime pose code. I adjusted the elbows and glove proportions, raised the wrist, projected the braid onto the fitted coat, and enlarged the pupils for the final pass.

The idle views show the raised fingers beside the receiver, a continuous slope from neck into sleeve, and a clear split between the dark boots and embroidered train. The glove sheet shows both thumbs and four separate fingers per hand. At portrait distance the layered locks have visible ridges at the crown and the glove digits overlap at their roots. The gesture is posed near the radio without a contact constraint. The train uses a single shell and may intersect a leg during a stride. These sheets cover static poses only.

From tools/characters/Zofia, run `python paint.py` then `blender -b -t 2 --factory-startup --python-exit-code 1 -P build.py`. With Vite running on port 5173, run `node tools/characters/Zofia/review.cjs idle neutral close gloves` from the repository root.

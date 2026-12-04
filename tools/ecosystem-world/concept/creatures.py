"""Ebblight concept painter: creature painters.

The locked creature silhouettes live in eblib.py, section 12, so that one import gives a
frame script everything it needs. This module only re-exports them for scripts that still
say `import creatures`. New scripts should use `from eblib import *`.

The earlier two-legged crane hunter drafted here was dropped: it read as a long-legged
bird. The hunter of the tidal galleries is the lintel (see eblib.lintel).
"""
from eblib import (PLAYER_CURL, PLAYER_DIM, PLAYER_REST, PLAYER_STAND, STUD_OPEN, STUD_SHUT, STUD_SIDE,  # noqa: F401
                   actor_emission, floater, ink_actor, lintel, paint_stud, player, put_grazers,
                   put_hunter, put_player, shutter, stud)

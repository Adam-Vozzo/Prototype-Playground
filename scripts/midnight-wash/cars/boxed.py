"""
The cars out of the mystery box. Each is a module of its own here, and a file of its own in the game (src/prototypes/midnight-wash/cars/box/<id>.bin), fetched when it's wanted.
To add one: write <id>.py with build(), add its id below, then `python3 scripts/midnight-wash/cars/build.py <id>`. What's particular to it is written at the top of its own module:
  STANCE = (overhang kept, height of the corner at the tail)        see stance.py
  TAIL = (top of the rear bumper, front edge of the boot lid or None)   see damage.py
  OWN = ('gt', 'cage')        fittings it comes with, so the part isn't drawn over them (extras.py)
  dress(c)        if it has one, gets the car last of all, parts and damage included, to move what landed in the wrong place
  OPEN = True       no roof: what would stand on it goes on the boot
"""
import importlib, importlib.util
BOX = [c for c in ('tsubame', 'tatsu', 'arashi', 'oni', 'tento', 'mame',
                   'nagare', 'kage', 'akuma', 'kujira', 'kirin', 'hayate', 'hien', 'yoake', 'kurotori', 'tsuru', 'hoshi', 'bakuon', 'kuma', 'daikoku', 'nezumi', 'momo') if importlib.util.find_spec(c)]
particular = lambda what: {c: getattr(m, what) for c in BOX if hasattr(m := importlib.import_module(c), what)}

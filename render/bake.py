"""blender -b -t 6 --factory-startup -P render/bake.py -- wide /path/to/output"""
import sys
from pathlib import Path

sys.path.insert(0,str(Path(__file__).resolve().parent))
sys.dont_write_bytecode=True
from studio import job

if job in ('wide','portrait'):
    import portico
elif job in ('dove','study'):
    import wildlife
else:
    raise ValueError('Expected wide, portrait, study or dove')

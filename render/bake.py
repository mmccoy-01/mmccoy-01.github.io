"""blender -b -t 6 --factory-startup -P render/bake.py -- wide /path/to/output"""
import sys
from pathlib import Path

sys.path.insert(0,str(Path(__file__).resolve().parent))
sys.dont_write_bytecode=True
from studio import job

if job in ('wide','portrait','mirror','mirror-tall'):
    import portico
elif job in ('grove','grove-tall'):
    import grove
elif job in ('basin','basin-tall'):
    import basin
elif job=='pollinators':
    import pollinators
elif job in ('dove','study'):
    import wildlife
else:
    raise ValueError('Expected wide, portrait, mirror, mirror-tall, study, dove, pollinators, grove, grove-tall, basin or basin-tall')

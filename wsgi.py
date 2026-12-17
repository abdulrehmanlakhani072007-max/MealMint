"""Set MEAL_ORIGIN before importing this module on the host."""
import os
if not os.environ.get('MEAL_ORIGIN','').startswith('https://'):
    raise RuntimeError('Configure MEAL_ORIGIN before deployment')
from backend.server import application

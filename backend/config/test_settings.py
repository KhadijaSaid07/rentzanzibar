"""
Offline test settings used only when running automated unit tests without
a local PostgreSQL server active. Production and development always use
PostgreSQL (rent_db) via config/settings.py.
"""

from config.settings import *  # noqa: F401, F403

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": ":memory:",
    }
}

# Disable auth rate throttling during automated test runs
REST_FRAMEWORK = {
    **REST_FRAMEWORK,
    "DEFAULT_THROTTLE_RATES": {
        "auth": "1000/minute",
    },
}

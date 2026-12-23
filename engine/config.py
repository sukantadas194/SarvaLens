"""Settings from .env. Your company and ICP live in the app (see workspace.py)."""
import logging
import os
import re
from pathlib import Path

from dotenv import load_dotenv, set_key, unset_key

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
log = logging.getLogger("sarvalens")

DATA = Path(os.getenv("SARVALENS_DATA", ROOT / "data"))
DATA.mkdir(exist_ok=True)
PORT = int(os.getenv("SARVALENS_PORT", "5000"))


def env(name):
    return (os.getenv(name) or "").strip().strip('"').strip("'")


def gemini_keys():
    return [k.strip() for k in env("GEMINI_API_KEYS").split(",") if k.strip()]


AI_AND_SEARCH = ("GROQ_API_KEY", "GEMINI_API_KEYS", "COHERE_API_KEY", "TAVILY_API_KEY", "SERPER_API_KEY")


def save_key(name, value):
    """Write one key to .env on this computer. An empty value removes it."""
    value = value.strip()
    if not re.fullmatch(r"[\x21-\x7e]{0,600}", value) or any(c in value for c in "'\"\\`$"):
        raise ValueError("That doesn't look like an API key.")
    f = ROOT / ".env"
    f.touch(mode=0o600)
    if value:
        set_key(str(f), name, value)
        os.environ[name] = value
    else:
        unset_key(str(f), name)
        os.environ.pop(name, None)

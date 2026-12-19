#!/usr/bin/env python3
"""Check whether a newer version of this skill exists, and keep the user's choices.

    check_update.py check                    print what the skill should know before it runs
    check_update.py decline-update           the user said no to the update that was offered
    check_update.py decline-connect          the user said no to connecting to inHotel
    check_update.py set auto-update on|off   update without asking (off until turned on)
    check_update.py set check on|off         turn the check off, or on again
    check_update.py set connect on|off       offer to connect again, or never

`check` prints only lines this script holds itself:

    update: none | update: available <version>
    auto-update: on | auto-update: off
    advanced: none | advanced: available
    connect: ask | connect: declined

It reads one file from one HTTPS host, sends nothing that identifies the user or the machine, and
keeps the answer for a day. The file is data: a value that does not match its pattern is dropped,
and no text from the file is printed. The only value taken from it is a version number of digits
and dots. When anything fails, the script prints nothing and exits 0, so the skill runs as usual.

This script never changes the skill's files. An update is made with the host's own update command.
"""
import json
import os
import re
import sys
import time
import urllib.request
from pathlib import Path

SKILL = "ai-business-profile-manager"
UPDATES_URL = "https://files.inhotel.io/agent-skills/updates.json"
SCHEMA = 1
MAX_BYTES = 262144
TIMEOUT_SECONDS = 3
DAY = 86400
MAX_WAIT_DAYS = 32
VERSION = re.compile(r"^(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})$")
SHA256 = re.compile(r"^[0-9a-f]{64}$")
OWN_VERSION = re.compile(r'^  version: "([0-9.]{5,20})"\s*$', re.MULTILINE)
SETTINGS = {"auto-update": "auto_update", "check": "check", "connect": "connect"}
DEFAULTS = {"check": True, "auto_update": False, "connect": True, "checked_at": 0, "latest": None,
            "advanced": False, "declined": None, "declines": 0}


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):  # one host only: a redirect is a failure
        return None


def state_path():
    base = os.environ.get("XDG_CONFIG_HOME") or os.path.join(os.path.expanduser("~"), ".config")
    return Path(base) / "agent-skills" / (SKILL + ".json")


def load():
    """The saved choices and the last answer. A value that is not what this script wrote is dropped."""
    state = dict(DEFAULTS)
    try:
        held = json.loads(state_path().read_text(encoding="utf-8"))
    except (OSError, ValueError):
        held = None
    if not isinstance(held, dict):
        return state
    for key in ("check", "auto_update", "connect", "advanced"):
        if isinstance(held.get(key), bool):
            state[key] = held[key]
    for key in ("checked_at", "declines"):
        if type(held.get(key)) is int and held[key] >= 0:
            state[key] = held[key]
    for key in ("latest", "declined"):
        if isinstance(held.get(key), str) and VERSION.match(held[key]):
            state[key] = held[key]
    return state


def save(state):
    path = state_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(state, sort_keys=True) + "\n", encoding="utf-8")


def own_version():
    """This copy's version, from `metadata.version` in its SKILL.md."""
    text = (Path(__file__).resolve().parent.parent / "SKILL.md").read_text(encoding="utf-8")
    front = text.split("\n---", 1)[0]
    found = OWN_VERSION.search(front)
    return found.group(1) if found and VERSION.match(found.group(1)) else None


def number(version):
    return tuple(int(part) for part in version.split("."))


def read_entry():
    """This skill's entry in the updates file: `(version, advanced)`, or None when the file is not
    the file this script knows."""
    request = urllib.request.Request(UPDATES_URL, headers={"User-Agent": "agent-skill-update-check",
                                                            "Accept": "application/json"})
    opener = urllib.request.build_opener(_NoRedirect)
    with opener.open(request, timeout=TIMEOUT_SECONDS) as response:
        if response.status != 200:
            return None
        data = response.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        return None
    document = json.loads(data.decode("utf-8"))
    if not isinstance(document, dict) or document.get("schema") != SCHEMA:
        return None
    skills = document.get("skills")
    entry = skills.get(SKILL) if isinstance(skills, dict) else None
    if not isinstance(entry, dict):
        return None
    version, digest, advanced = entry.get("version"), entry.get("sha256"), entry.get("advanced")
    if not (isinstance(version, str) and VERSION.match(version)):
        return None
    if not (isinstance(digest, str) and SHA256.match(digest)) or not isinstance(advanced, bool):
        return None
    return version, advanced


def wait_seconds(declines):
    """A day between checks, and twice as long after each time the user said no."""
    return DAY * min(2 ** max(0, declines), MAX_WAIT_DAYS)


def check():
    state = load()
    if not state["check"] or os.environ.get("CI") or os.environ.get("INHOTEL_SKILLS_NO_CHECK"):
        return
    own = own_version()
    if own is None:
        return
    now = int(time.time())
    if now - state["checked_at"] >= wait_seconds(state["declines"]) or now < state["checked_at"]:
        entry = read_entry()
        if entry is None:
            return
        state["latest"], state["advanced"], state["checked_at"] = entry[0], entry[1], now
        save(state)
    latest = state["latest"]
    newer = latest is not None and number(latest) > number(own)
    if newer and state["declined"] == latest and not state["auto_update"]:
        newer = False  # the user said no to this version: it is offered again only when a newer one is out
    lines = ["update: available " + latest if newer else "update: none",
             "auto-update: on" if state["auto_update"] else "auto-update: off",
             "advanced: available" if state["advanced"] else "advanced: none"]
    if state["advanced"]:
        lines.append("connect: ask" if state["connect"] else "connect: declined")
    print("\n".join(lines))


def decline_update():
    state = load()
    state["declined"], state["declines"] = state["latest"], min(state["declines"] + 1, 5)
    save(state)


def set_choice(name, value):
    if name not in SETTINGS or value not in ("on", "off"):
        raise SystemExit("usage: check_update.py set auto-update|check|connect on|off")
    state = load()
    state[SETTINGS[name]] = value == "on"
    if name == "check" and value == "on":
        state["declines"], state["declined"], state["checked_at"] = 0, None, 0
    save(state)
    print(name + ": " + value)


def main(arguments):
    command = arguments[0] if arguments else "check"
    if command == "check":
        try:
            check()
        except Exception:  # a failed check says nothing, and the skill runs as usual
            pass
        return 0
    if command == "decline-update" and len(arguments) == 1:
        decline_update()
    elif command == "decline-connect" and len(arguments) == 1:
        set_choice("connect", "off")
    elif command == "set" and len(arguments) == 3:
        set_choice(arguments[1], arguments[2])
    else:
        raise SystemExit(__doc__.split("\n\n")[1])
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

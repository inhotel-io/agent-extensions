#!/usr/bin/env python3
"""Check whether a newer version of this skill exists, and keep the user's choices.

    skill_update_check.py                            check, and print what the skill must act on
    skill_update_check.py set auto_update on|off     update without asking (off until turned on)
    skill_update_check.py set update_check on|off    turn the check off, or on again
    skill_update_check.py set upgrade_prompt on|off  offer the advanced skill again, or never

The check prints only lines this script holds itself, and nothing when there is nothing to do:

    AUTO_UPDATE <this version> <newer version>       update without asking
    UPDATE_AVAILABLE <this version> <newer version>  ask the user, or update when no one is present
    ADVANCED_AVAILABLE                               the platform runs more of this skill
    UPGRADE_PROMPT_OFF                               the user turned the offer of it off

The skill's code and version come from `name` and `metadata.version` in the skill's SKILL.md, so
every skill holds the same script. It reads one file from one HTTPS host, sends nothing that
identifies the user or the machine, and keeps the answer for a day. The file is data: a value that
does not match its pattern is dropped, and no text from the file is printed. The only value taken
from it is a version number of digits and dots. When anything fails, the script prints nothing and
exits 0, so the skill runs as usual.

This script never changes the skill's files. An update is made with the host's own update command.
"""
import json
import os
import re
import sys
import time
import urllib.request
from pathlib import Path

SKILL_MD = Path(__file__).resolve().parents[2] / "SKILL.md"
UPDATES_URL = "https://files.inhotel.io/agent-skills/updates.json"
SCHEMA = 1
MAX_BYTES = 262144
TIMEOUT_SECONDS = 3
DAY = 86400
LOCK_SECONDS = 2
VERSION = re.compile(r"^(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})\Z")
SHA256 = re.compile(r"^[0-9a-f]{64}\Z")
OWN_NAME = re.compile(r'^name: "?([a-z0-9]+(?:-[a-z0-9]+)*)"?\s*$', re.MULTILINE)
OWN_VERSION = re.compile(r'^  version: "([0-9.]{5,20})"\s*$', re.MULTILINE)
SETTINGS = {"auto_update": "auto_update", "update_check": "check", "upgrade_prompt": "connect"}
DEFAULTS = {"check": True, "auto_update": False, "connect": True, "checked_at": 0, "latest": None,
            "advanced": False}


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):  # one host only: a redirect is a failure
        return None


def front_matter():
    """The frontmatter of this skill's SKILL.md, or None when it cannot be read."""
    try:
        return SKILL_MD.read_text(encoding="utf-8").split("\n---", 1)[0]
    except (OSError, ValueError):
        return None


def skill_code():
    """This skill's code, from `name` in its SKILL.md."""
    found = OWN_NAME.search(front_matter() or "")
    return found.group(1) if found and len(found.group(1)) <= 64 else None


def own_version():
    """This copy's version, from `metadata.version` in its SKILL.md."""
    found = OWN_VERSION.search(front_matter() or "")
    return found.group(1) if found and VERSION.match(found.group(1)) else None


def state_path(code):
    base = os.environ.get("XDG_CONFIG_HOME") or os.path.join(os.path.expanduser("~"), ".config")
    return Path(base) / "agent-skills" / (code + ".json")


def load(code):
    """The saved choices and the last answer. A value that is not what this script wrote is dropped."""
    state = dict(DEFAULTS)
    try:
        held = json.loads(state_path(code).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        held = None
    if not isinstance(held, dict):
        return state
    for key in ("check", "auto_update", "connect", "advanced"):
        if isinstance(held.get(key), bool):
            state[key] = held[key]
    for key in ("checked_at",):
        if type(held.get(key)) is int and held[key] >= 0:
            state[key] = held[key]
    for key in ("latest",):
        if isinstance(held.get(key), str) and VERSION.match(held[key]):
            state[key] = held[key]
    return state


def update(code, change):
    """Read the state, make one change and write it back, one writer at a time. A writer changes
    only its own keys, so a check never undoes a choice the user saved while it ran."""
    path = state_path(code)
    path.parent.mkdir(parents=True, exist_ok=True)
    lock = path.with_name(path.name + ".lock")
    deadline = time.monotonic() + LOCK_SECONDS
    while True:
        try:
            os.close(os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY))
            break
        except FileExistsError:
            if time.monotonic() >= deadline:
                break  # a writer that died left the lock: go on, and remove it below
            time.sleep(0.02)
    try:
        state = load(code)
        change(state)
        temporary = path.with_name(path.name + "." + str(os.getpid()) + ".tmp")
        temporary.write_text(json.dumps(state, sort_keys=True) + "\n", encoding="utf-8")
        os.replace(temporary, path)  # a reader sees the old file or the new one, never half of one
    finally:
        try:
            os.unlink(lock)
        except OSError:
            pass
    return state


def number(version):
    return tuple(int(part) for part in version.split("."))


def read_entry(code):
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
    entry = skills.get(code) if isinstance(skills, dict) else None
    if not isinstance(entry, dict):
        return None
    version, digest, advanced = entry.get("version"), entry.get("sha256"), entry.get("advanced")
    if not (isinstance(version, str) and VERSION.match(version)):
        return None
    if not (isinstance(digest, str) and SHA256.match(digest)) or not isinstance(advanced, bool):
        return None
    return version, advanced


def check():
    code, own = skill_code(), own_version()
    if code is None or own is None:
        return
    state = load(code)
    if not state["connect"]:
        print("UPGRADE_PROMPT_OFF")  # the user's own choice: said even when the check is off
    if not state["check"] or os.environ.get("INHOTEL_SKILLS_NO_CHECK"):
        return
    now = int(time.time())
    if now - state["checked_at"] >= DAY or now < state["checked_at"]:
        entry = read_entry(code)
        if entry is None:
            return
        state = update(code, lambda held: held.update(latest=entry[0], advanced=entry[1],
                                                      checked_at=now))
    latest, lines = state["latest"], []
    if latest is not None and number(latest) > number(own):
        kind = "AUTO_UPDATE" if state["auto_update"] else "UPDATE_AVAILABLE"
        lines.append(kind + " " + own + " " + latest)
    if state["advanced"] and state["connect"]:
        lines.append("ADVANCED_AVAILABLE")
    if lines:
        print("\n".join(lines))


def set_choice(code, name, value):
    if name not in SETTINGS or value not in ("on", "off"):
        raise SystemExit("usage: skill_update_check.py set "
                         "auto_update|update_check|upgrade_prompt on|off")
    def change(state):
        state[SETTINGS[name]] = value == "on"
        if name == "update_check" and value == "on":
            state["checked_at"] = 0  # check again on the next run

    update(code, change)
    print(name + ": " + value)


def main(arguments):
    command = arguments[0] if arguments else "check"
    if command == "check":
        try:
            check()
        except Exception:  # a failed check says nothing, and the skill runs as usual
            pass
        return 0
    code = skill_code()
    if code is None:
        raise SystemExit("This skill's SKILL.md names no skill.")
    if command == "set" and len(arguments) == 3:
        set_choice(code, arguments[1], arguments[2])
    else:
        raise SystemExit(__doc__.split("\n\n")[1])
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

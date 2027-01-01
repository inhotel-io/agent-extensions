# Skills

One folder per skill, named by the skill's code, in the
[Agent Skills format](https://agentskills.io/specification):

```
skills/<code>/
  SKILL.md          where an agent starts, with the skill's name and description
  SKILL_public.md   the skill's instructions
  NOTICE            who owns the skill, and whose work it builds on
  ...               any files the instructions use
  scripts/platform/, references/platform/
                    inHotel's files: the update check, and how to update
```

inHotel writes `SKILL.md` and the `platform/` files. The rest is the
publisher's. `SKILL.md` has an agent do three things, in this order:

1. **Check for a newer version.** The check reads one public file and sends
   nothing about you. It keeps your choices in
   `~/.config/agent-skills/<code>.json`. The skill asks before it updates, but
   not in a run with nobody present, such as a scheduled one. You can let it
   always update without asking, or turn the check off.
2. **Run the skill.** The agent follows `SKILL_public.md`, which needs no
   account. If the agent is connected to inHotel's skills server and your
   account has the advanced version, it runs that one instead.
3. **Offer the advanced version**, once, after the result, when it would help
   with the request. You can turn the offer off.

Each folder holds the newest version of its skill. Earlier versions are in this
repository's history and in its [releases](https://github.com/inhotel-io/agent-extensions/releases),
one zip each.

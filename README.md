# Agent Extensions

Skills for AI agents in travel and hospitality, published by
[inHotel](https://www.inhotel.io/). Anyone may use, change and share them under
the [Apache License 2.0](LICENSE).

## Skills

Each folder in [`skills/`](skills/) is one skill in the
[Agent Skills format](https://agentskills.io/specification): a `SKILL.md` with
its instructions, the files those instructions use, and a `NOTICE` that names
who owns the skill. The [inHotel skill catalogue](https://www.inhotel.io/agent-skills/catalog)
lists the same skills, each with its own page.

Each version of a skill is also a [release](https://github.com/inhotel-io/agent-extensions/releases)
of this repository, `<skill>-<version>`, with the skill as one zip,
`<skill>-<version>.zip`.

## Use a skill

- **Claude Code:** add this repository as a plugin marketplace and install its
  plugin, which holds every skill here:

  ```
  /plugin marketplace add inhotel-io/agent-extensions
  /plugin install agent-extensions@agent-extensions
  ```

  To take one skill only, copy its folder into `~/.claude/skills/`, or into a
  project's `.claude/skills/`.
- **Claude apps that take uploaded skills:** download the skill's zip from its
  release and upload it.
- **Codex and other agents:** copy the skill's folder to where the agent reads
  skills, such as `~/.agents/skills/` for Codex.

## How skills get here

inHotel publishes every skill here from its platform. A release adds the new
version of one skill: its folder in `skills/`, replacing the earlier version,
and its release with the zip. A skill's folder changes only with a release, so
propose a change in an issue rather than editing it.

## Contributing

To offer a skill of your own, or a change to one, see
[CONTRIBUTING.md](CONTRIBUTING.md).

## License

[Apache License 2.0](LICENSE). Keep the [NOTICE](NOTICE) file, and the `NOTICE`
of each skill you use, with any copy you share.

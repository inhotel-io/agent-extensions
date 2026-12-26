# Agent Extensions

Reusable tools and skills for AI agents in travel and hospitality, published by
[inHotel](https://www.inhotel.io/). Anyone may use, change and share them under
the [Apache License 2.0](LICENSE).

## Tools

| Tool | Purpose |
| --- | --- |
| [Floating Chat](tools/floating-chat/README.md) | Embeddable floating chat for travel and hospitality websites and A2A-compatible agents |
| [Focus Chat](tools/focus-chat/README.md) | Contextual chat launched from links or buttons, with page-specific context for A2A-compatible agents |
| [Mobile Chat](tools/mobile-chat/README.md) | Standalone mobile chat for shareable links and A2A-compatible agents |

The tools are standalone projects with their own dependencies, tests and
installation instructions. See [the tools directory](tools/README.md).

## Skills

Each folder in [`skills/`](skills/) is one skill in the
[Agent Skills format](https://agentskills.io/specification): a `SKILL.md`, where
an agent starts, and the files it uses. [`skills/README.md`](skills/README.md)
says what each file is for. The [inHotel skill catalogue](https://www.inhotel.io/agent-skills/catalog)
lists the same skills, each with its own page.

Each version of a skill is also a [release](https://github.com/inhotel-io/agent-extensions/releases)
of this repository, `<skill>-<version>`, with the skill as one zip,
`<skill>-<version>.zip`.

## Use a skill

- **Claude Code:** copy the skill's folder into `~/.claude/skills/`, or into a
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

To contribute a tool or skill, see
[CONTRIBUTING.md](CONTRIBUTING.md).

## License

[Apache License 2.0](LICENSE).

# Contributing

## Tools

Open issues and pull requests for standalone tools here. Run the tests and
build documented in the tool’s README before proposing a change. For new
tools, follow [the tools directory conventions](tools/README.md).

## Skills

inHotel publishes the skills here from its platform, and a skill's folder
changes only with a release. So a contribution starts as an issue.

## Offer a skill

Open an issue with a link to your skill: a folder in a public repository, or
a zip, in the [Agent Skills format](https://agentskills.io/specification). Say
who owns it.

inHotel then:

1. brings the skill into its platform as it is, and records where it came
   from;
2. reads its instructions and every script it holds;
3. publishes it here as a new skill, with its own release. Your instructions
   are in `SKILL_public.md`, word for word, and your other files keep their
   places. inHotel adds a `SKILL.md` where an agent starts, and its own files in
   `platform/` folders: [`skills/README.md`](skills/README.md) says what they do.

A skill is accepted when:

- it is shared under the Apache License 2.0, the licence of this repository;
- its `SKILL.md` has a `name` and a `description`, and it holds no
  `SKILL_public.md` and no `scripts/platform/`, `references/platform/` or
  `assets/platform/`, which inHotel writes;
- it carries a `NOTICE` that names you as its owner, and anyone whose work it
  builds on;
- its files hold no password, key or token;
- it does nothing a visitor or a business would not expect from its
  description.

## Change a skill

Open an issue that says what to change and why. A pull request against the
skill's folder is welcome to show the change. inHotel makes the change in the
skill's source and publishes it as a new version, and then closes the pull
request.

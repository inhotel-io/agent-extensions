# Open-source tools

Standalone tools live in `tools/<name>/`. Each tool is independently buildable,
with its own README, dependencies, license notices, tests and deployment
examples.

| Tool | Purpose |
| --- | --- |
| [Floating Chat](floating-chat/README.md) | Floating chat for any compatible A2A agent |
| [Focus Chat](focus-chat/README.md) | Contextual chat from links and buttons for any compatible A2A agent |
| [Mobile Chat](mobile-chat/README.md) | Mobile-optimized standalone chat from direct links and QR codes |

## Shared libraries

[`shared/chat/`](shared/chat/README.md) contains canonical reusable chat
components and generated source distribution tooling. Each consuming tool
retains its own standalone dependencies and build.

## Conventions

- Use a lowercase, hyphenated directory name.
- Include a README with installation, configuration, build, tests and hosting
  instructions, along with dependency manifests and lockfiles.
- License tools under Apache 2.0. Include a LICENSE, NOTICE and applicable
  third-party license and attribution notices in each distribution.
- Keep the tool's dependencies, version and build outputs independent from the
  skills and from other tools.
- Add a workflow in `.github/workflows/` to build and test changes.

GoVisit-specific distributions may retain a synchronized copy of shared tools.
Floating Chat and Focus Chat have their canonical source here, with synchronized
source distributions in [GoVisit Toolkit](https://github.com/inhotel-io/govisit-toolkit/tree/main/tools).
GoVisit owns the hosted Floating Chat deployment and public embed URLs. inHotel
owns the hosted Focus Chat deployment and public embed URLs.

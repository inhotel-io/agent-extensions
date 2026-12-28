# Shared chat UI

The authoritative source for reusable inHotel chat components, configuration,
translations and agent helpers. The initial implementation is extracted from
Floating Chat without changing its runtime behavior or default appearance.

Each consuming tool ships a pinned **source distribution** of the shared files.
This makes its own checkout, dependency lockfile and build directory sufficient,
including the GoVisit Toolkit mirror and Floating Chat's existing Docker context.

- Floating Chat retains its existing component and helper paths. The sync tool
  writes the exact canonical bytes into those paths and synchronizes the Markdown
  rules in `styles/global.css` in place, keeping the existing CSS cascade.
- Focus Chat receives a self-contained distribution at `vendor/shared-chat/`,
  including license and attribution files and a standalone Markdown stylesheet.
- The shared package owns the presentational components including SendIcon,
  header, composer, message rendering, agent cards and the UI schema. App shells,
  configuration precedence, embed and popup behavior, storage policies and
  product-specific transport metadata remain with each consuming product.

## Published agent contacts

The shared parser reads the inHotel A2A metadata extension at
`https://www.inhotel.io/agents/extensions/inhotel-metadata`. Its optional
`params.contactDetails` is the ordered list of public phone and email records
resolved by the card publisher. Each record has either `phone_number` (E.164)
or `email_address`, optionally with localized `labels`, `owner_type`,
`place_gers_id` and `display_rank`.

An empty list means no contacts were published for this card. `primaryAgentContacts`
takes the first valid number and first valid email independently, then uses a
deployment's `contact_phone` or `contact_email` fallback if that channel is
missing. These display contacts do not determine contact form delivery.

## Updating consumers

From the repository root, edit the files here, bump the shared source version
when publishing changes, then run the applicable commands:

```sh
node tools/shared/chat/sync.cjs --target floating-chat
node tools/shared/chat/sync.cjs --target focus-chat
node tools/shared/chat/sync.cjs --target floating-chat --check
node tools/shared/chat/sync.cjs --target focus-chat --check
```

The manifest in each distribution pins the canonical version and SHA-256 for
every generated file (and for the embedded Markdown CSS block). A standalone
consumer can verify its copy without access to this repository. CI compares the
actual distributions against the authoritative source. When changing the
portable configuration schema or translations, also run Floating Chat's existing
UI bundle/reference synchronization scripts. The tool-specific build and tests
verify the resulting distributions.

No framework-specific application shell is part of this package. Consumers own
the runtime peer dependencies for their selected components and may supply a
custom React theme or style provider. Any supported runtime changes must pass
consumer build, test and rendered-behavior parity checks.

[Apache License 2.0](LICENSE) · [Notices](THIRD_PARTY_NOTICES.md).

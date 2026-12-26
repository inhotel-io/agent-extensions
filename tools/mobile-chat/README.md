# Mobile Chat

Mobile Chat is a standalone Next.js interface for connecting guests and travelers with Agent2Agent (A2A) compatible assistants through a shareable mobile link or QR code.

See the [Mobile Chat product documentation](https://www.inhotel.io/en/docs/products/mobile-chat/overview) for configuration, URL parameters and branding.

## Local development

Use Node.js 20.19 or later (or a supported Node.js 22 or 24 LTS release). From this directory, install dependencies and start the development server.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run dev
```

Open `http://localhost:3000/`. The chat path is `/chat?agent_card_url=YOUR_AGENT_CARD_URL&skill_name=YOUR_SKILL&source_channel=YOUR_CHANNEL`. Use URL-encoded query parameters. `NEXT_PUBLIC_INHOTEL_API_URL` optionally overrides the default public inHotel API origin for widget settings.

## Build and host

```sh
npm run lint
npm run build
node --test tests/*.test.mjs
```

The original `npm run start` script is retained for compatibility. Because the production output is standalone, the Dockerfile is the recommended production hosting method.

The included Dockerfile builds a standalone image from this directory.

```sh
docker build -t mobile-chat:local .
docker run --rm -p 3000:3000 mobile-chat:local
```

The existing hosted application is at [mobile-chat.inhotel.io](https://mobile-chat.inhotel.io/).

## Source recovery

The application files were imported on 26 December 2026 from the original `inhotel-mobile-chat-handover.zip` archive dated 18 April 2026. [SOURCE-RECOVERY.json](SOURCE-RECOVERY.json) records the archive checksum and the hashes of its original imported application files. The archived application identifies itself as version 0.1.0. The recovered source has been reconciled with the later May 4 production image. The browser JS/CSS chunks (13), server JavaScript chunks (37), compiled route JavaScript files (9) and public assets (5) are byte-identical to the deployed application package. [DEPLOYED-ARTIFACTS.json](DEPLOYED-ARTIFACTS.json) records their SHA-256 hashes and the deployed image digest. The original Git history is still unavailable. After building, run `node scripts/verify-deployed-artifacts.mjs` from this tool directory to compare the application artifacts to this recorded production baseline.

The source recovery preserves the original application code, dependency lockfile and self-hostable Dockerfile. The Next.js build configuration explicitly scopes output tracing and Turbopack to the tool directory for independent monorepo builds. The archived stylesheet has only a trailing blank line removed. Retired Docusaurus documentation and environment-specific production deployment manifests are excluded. Documentation is maintained in the shared inHotel and GoVisit content repositories. The application source matches the verified production application artifacts. Container OS, native dependencies and generated build metadata may differ by platform or build environment. Production hosting and rollout remain separately managed.

## License

[Apache License 2.0](LICENSE). Dependencies retain their respective licenses. See [third-party notices](THIRD_PARTY_NOTICES.md).

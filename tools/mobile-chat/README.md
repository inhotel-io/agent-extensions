# Mobile Chat

Mobile Chat is a standalone Next.js interface for connecting guests and travelers with Agent2Agent (A2A) compatible assistants through a shareable mobile link or QR code.

See the [Mobile Chat product documentation](https://www.inhotel.io/en/docs/products/mobile-chat/overview) for configuration, URL parameters and branding.

## Local development

Use the Node.js 24 LTS version pinned in `.nvmrc` and the Dockerfile. From this directory, install dependencies and start the development server.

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

The source recovery preserves the original application code, dependency lockfile and self-hostable Dockerfile. The Next.js build configuration explicitly scopes output tracing and Turbopack to the tool directory for independent monorepo builds. The archived stylesheet has only a trailing blank line removed. Retired Docusaurus documentation and environment-specific production deployment manifests are excluded. Documentation is maintained in the shared inHotel and GoVisit content repositories. The application source matches the verified production application artifacts. Container OS, native dependencies and generated build metadata may differ by platform or build environment. Production hosting is managed by the manually dispatched GitHub-to-GKE release workflow. See [Deployment](#deployment).

## Deployment

The [Mobile Chat workflow](../../.github/workflows/mobile-chat.yml) builds, lints, tests and smoke-tests the container on pull requests and main. A production release is manually dispatched from `main` only.

```sh
gh workflow run mobile-chat.yml --repo inhotel-io/agent-extensions --ref main -f mode=publish -f verify_baseline=true
```

`publish` builds, tests and publishes a uniquely tagged image to the regional Artifact Registry without changing GKE. For a controlled production rollout, use `mode=deploy`. `verify_baseline=true` additionally confirms that all 64 application artifacts in the release container match the original verified production image. Enable this when testing the initial handover; leave it false for later intentional application changes.

The release identity uses GitHub OIDC through Workload Identity Federation. Repository variables `MOBILE_CHAT_WIF_PROVIDER` and `MOBILE_CHAT_SERVICE_ACCOUNT` contain the provider resource name and service account email. The account can publish to the designated regional registry repository and change only the `inhotel-mobile-chat` Deployment in namespace `inhtoel-agent-app`. No Google Cloud service account key is required. The binding restricts the repository ID, owner, main branch, workflow and manual-dispatch event. The deployed image is pinned to a digest. The workflow preserves the prior image reference, waits for readiness and checks the live home page, missing-agent redirect and chat page. Failed rollout or HTTP checks restore the preceding image and verify recovery. The SHA plus workflow-run tag preserves each published image for traceability and rollback.

The existing Kubernetes service and ingress are maintained separately. The workflow patches the deployment image only. Do not apply old handover resource manifests to the running service without reviewing current Kubernetes state.

## License

[Apache License 2.0](LICENSE). Dependencies retain their respective licenses. See [third-party notices](THIRD_PARTY_NOTICES.md).

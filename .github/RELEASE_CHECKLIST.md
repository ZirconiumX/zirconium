# Release checklist

Maintainers only. Publishing is triggered by a GitHub release: `.github/workflows/publish.yml`
runs when a release is published, and `prepublishOnly` runs typecheck, lint, tests and the build
before `npm publish --provenance`. Prereleases are published to the `next` dist-tag; stable
releases go to `latest`.

## 1. Prepare

- [ ] `main` is green (CI on Node 20/22/24 and the session adapter job) and your checkout is up to date.
- [ ] Pick the version: patch for fixes, minor for features or breaking changes while on `0.x`.
- [ ] For `1.0.0`: the M4 validation checklist (`docs/validation.md`) is complete and `docs/compatibility.md` reflects the results.
- [ ] Bump `package.json` and the lockfile: `npm version x.y.z --no-git-tag-version`
- [ ] Add a `CHANGELOG.md` entry for `x.y.z` with the date, breaking changes first, then features and fixes.

## 2. Verify locally

- [ ] `npm ci`
- [ ] `npm run lint`
- [ ] `npm run typecheck`
- [ ] `npm run typecheck:api`
- [ ] `npm test`
- [ ] `npm run build`
- [ ] Optional: `npm run test:coverage` and the adapter integration tests against local databases.
- [ ] `npm pack --dry-run` contains only `dist`, `package.json` and the expected metadata.

## 3. Release

- [ ] Commit `chore: release vx.y.z` and push to `main`.
- [ ] Create the GitHub release: tag `vx.y.z` on `main`, title `vx.y.z`, notes copied from the changelog.
- [ ] Publishing the release starts the Publish workflow. Watch it finish before announcing.

## 4. Verify the published package

- [ ] Wait for npm propagation (usually a few minutes), then check the dist-tags:
      `npm view @zirconiumx/zirconium dist-tags` shows `x.y.z` on `latest`.
- [ ] `npm view @zirconiumx/zirconium@x.y.z version` matches, and the npm page shows provenance.
- [ ] Smoke test the installed package in a clean directory:

      mkdir /tmp/zirconium-smoke && cd /tmp/zirconium-smoke
      npm init -y
      npm install @zirconiumx/zirconium baileys
      node -e "import('@zirconiumx/zirconium').then((m) => { m.Config.setup({ owner: '0', prefixes: ['.'] }); console.log(typeof m.Client) })"

- [ ] The release page and the README badge show the new version.

## 5. Release candidates

Use this for `1.0.0-rc.N` (and any later prerelease):

- [ ] Version is `x.y.z-rc.N` and the changelog entry is marked as a prerelease.
- [ ] Create the GitHub release with **Set as a pre-release** checked. The workflow then publishes with `--tag next`, so `latest` keeps pointing at the stable line.
- [ ] After propagation verify both tags:
      `npm view @zirconiumx/zirconium dist-tags` shows `next: x.y.z-rc.N` and an unchanged `latest`.
- [ ] Testers install with `npm install @zirconiumx/zirconium@next`.
- [ ] At least two weeks without critical findings before promoting to the final release.
- [ ] The final release repeats the full checklist and moves `latest` to `x.y.z`.

## 6. Announce

- [ ] Announce the release in GitHub Discussions and the project's usual channels.
- [ ] Open follow-up issues for anything deferred from the release.

## If something goes wrong

- npm does not allow unpublishing after 72 hours: prefer `npm deprecate` plus a patch release.
- If the workflow fails before publishing, fix the problem and re-run it or publish a new release.
- If the wrong version was published, deprecate it immediately and publish the correct one.

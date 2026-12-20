# Releasing

A release is a `vX.Y.Z` annotated tag on a commit on `main`, with a matching package version, lockfile
version and [changelog](../CHANGELOG.md) entry. Apps pin to it by putting the tag in the namespace URL.
Two steps are reviewed by a person: the pull request that prepares the version, and the approval that
lets the workflow publish. The rest is automated by [`scripts/release.mjs`](../scripts/release.mjs) and the
[Release workflow](../.github/workflows/release.yml).

## Release a version

1. **Write the changelog.** Keep adding entries under `## Unreleased` as work lands.
2. **Prepare the version** on a branch:

   ```sh
   npm run release -- prepare 0.5.0 --dry-run   # shows what would change
   npm run release -- prepare 0.5.0
   npm run build && npm run check
   ```

   `prepare` sets `package.json` and `package-lock.json` to the version and turns `Unreleased` into
   `## 0.5.0`, leaving an empty `Unreleased` above it. Nothing else changes. Commit the result, open a
   pull request and review the diff. Merge it to `main` once CI passes.
3. **Dry run the release.** In Actions, run **Release** on `main` with the version and `dry_run` on (the
   default). It runs every gate and prints what it would tag, but publishes nothing.
4. **Publish.** Run **Release** again with `dry_run` off. The `publish` job waits for a reviewer on the
   `release` environment, then tags, pushes the tag, checks the pinned URLs and creates the release page.

`npm run check` includes `npm run release:check`, so a pull request that bumps one version but not the
others, or breaks the changelog, fails CI long before a release.

## What gates a release

Nothing is tagged until all of these pass on the commit being released:

| Gate | Command |
| --- | --- |
| Versions, lockfile, changelog and built registry files agree, and nothing is left under `Unreleased` | `node scripts/release.mjs validate X.Y.Z` |
| The commit is on `main` and the tag does not exist elsewhere | `node scripts/release.mjs tag X.Y.Z --dry-run` |
| `public/r` is current, unit tests, types | `npm run check` |
| Browser tests, in Safari's engine | `npm run test:e2e` |
| A blank Next app installs every item, builds and reinstalls cleanly | `npm run test:install` |

After the tag is pushed, the workflow checks the result from the outside:

- `verify-pins` fetches every file in `public/r` from the pinned URL and requires it to match the
  committed file byte for byte. It retries, because the raw file host can lag behind a push.
- `test:install` runs again in a blank app, this time with `INSTALL_REGISTRY_URL` set to the pinned
  namespace URL, so shadcn itself installs from the tag.

## Retry

Every publishing step can be run again.

- `tag` does nothing when the tag already exists on the commit being released, creates a missing tag,
  and pushes a tag that was created but not pushed.
- The release page is only created if there is none.
- If a run fails, fix the cause if it was a gate and run **Release** again with the same version. If the
  fix needs a new commit, the tag has not been created yet, so the version can still be corrected on `main`
  through another pull request.

## Rollback

**Never move or delete a published tag.** Apps and caches may have used it already, and a tag that
points somewhere new makes two projects at the "same" version differ. The script refuses to.

- **Nothing was pushed.** Nothing to roll back. Fix the problem and run the release again.
- **The tag is pushed but the release is wrong.** Revert on `main` with a normal pull request. The hosted
  registry tracks `main`, so unpinned apps are repaired when it merges. Then release a patch version
  (`0.5.1`) whose changelog entry says what it fixes. Apps pinned to `v0.5.0` move to `v0.5.1` by
  changing the tag in their namespace URL.
- **The release page should not be recommended.** Edit it, mark it a pre-release, or delete the page
  (not the tag), and say which version replaces it. The tag stays so pinned apps keep resolving.
- **Verification failed after the tag was pushed.** Run **Release** again. If the files really differ
  from `public/r`, the tag points at the wrong commit and must not be used: release the next patch version.

## Pinning an app

```sh
node scripts/release.mjs pin-url 0.5.0
# https://raw.githubusercontent.com/humanator/ios-ui/v0.5.0/public/r/{name}.json
```

Use that as the `@ios` namespace in `components.json`. Items refer to each other as `@ios/<name>`, so the
whole install stays on the tag.

## Settings that only GitHub can enforce

- Create the `release` environment under **Settings → Environments** and add **required reviewers**.
  Without them the publish job starts immediately.
- Allow Actions to create tags and releases with the workflow token (`contents: write` is requested by the
  `publish` job only).
- Optionally protect `v*` tags under **Settings → Rules** so that existing tags can't be updated or deleted.

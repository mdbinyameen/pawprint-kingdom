# Releasing

Merging a pull request to `main` runs every test, makes a GitHub release with an APK, and updates [the web page](https://mdbinyameen.github.io/pawprint-kingdom/). The steps below stay off until their switch is on. Set switches under **Settings > Secrets and variables > Actions > Variables**.

| Switch | What it does | Needs these secrets |
| --- | --- | --- |
| `SIGNING` = `on` | Signs the APK, so new builds install over old ones | `PAWPRINT_KEYSTORE_BASE64`, `PAWPRINT_KEY_PASSWORD` |
| `PLAY_RELEASE` = `on` | Closed test (alpha) on Google Play | `SIGNING`, its two secrets and `PLAY_SERVICE_ACCOUNT_JSON` |
| `YOUTUBE_RELEASE` = `on` | Trailer on YouTube, once per version | `YOUTUBE_CLIENT_ID`, `YOUTUBE_CLIENT_SECRET`, `YOUTUBE_REFRESH_TOKEN` |

Keep the secrets in a GitHub environment named `release`, limited to the `main` branch.

## Once, by the account owner

1. Run `tools/new-upload-key.ps1` and store its two values as secrets. Back up the folder.
2. In Play Console, create the app as **Pawprint Kingdom**, a free game. The Play upload API cannot create an app.
3. Upload the first signed bundle by hand, which ties `com.bmtechstudios.pawprintkingdom` to the app. It is in the `signed` artifact of a run with `SIGNING` on.
4. Fill in the forms with the answers in [the listing](../store/listing.md), choose the target audience, and add testers to the closed track.
5. Give the Play service account access to this app: release to testing tracks only.
6. For YouTube, create an OAuth client with only the `youtube.upload` scope and authorise the channel. Then set `madeForKids` in `store/youtube.json`.

Until Google audits the API project, YouTube locks API uploads as private. To publish sooner, make it with `node tools/media.mjs trailer` and upload it in YouTube Studio.

## Each release

Raise `version` in `package.json`, edit `store/release-notes.txt`, then merge. The build number rises by itself.

# Publication audit · Episode Index

**19 December 2026 · Applied AI · TVmaze project only**

I asked OpenAI Codex to review the repository against the Submission Guidelines, fix the confirmed issues and repeat the audit before publication. This record separates inspection from execution. The mandatory prompt is reproduced below.

## First audit · bfbb378

Codex inspected the project root, working changes, tracked files, Git history, ignore rules, setup, dependencies and documentation without executing project code or editing the project. The five tracked files were README.md, .gitignore, app.js, index.html and styles.css. No apparent secrets or private paths were found in the nine distinct historical file versions scanned. Commit addresses used GitHub no-reply. This is a bounded check, not a guarantee.

| Finding | My decision and the reason |
| --- | --- |
| Logged-out GitHub and raw README returned 404. Anonymous cloning failed. Authenticated cloning worked. | I approved making the repository public after the repeat audit. A professor needs to be able to clone it independently. |
| Local HTML and CSS differed from GitHub and the fonts were untracked. | I chose the minimalist version. Commit `f804d37` includes the layout, all three font files, both licenses and the matching screenshot. |
| README omitted the learning process, challenges, limitations, assistance and demo. Setup and persistence needed more detail. | I asked for a walkthrough, the data flow, storage behavior, a first-person reflection and disclosure of AI contributions. See [README](README.md) and [screenshot](docs/episode-index.jpg). |
| No audit record. | I requested a record linking the findings to changes and repeat checks. This file is the sanitized project record. |
| Possible need for configuration or further exclusions. | No configuration or dependencies are required to run the app. Existing rules cover secrets in local environment files, dependencies, logs and common temporary files. No further exclusion was justified. |

## Separate testing and changes · 489076a

The first clean copy passed 24 of 27 grouped checks and 4 of 6 follow-up checks. I requested fixes for all five failures because they could hide an error, break a control or misrepresent progress. Codex implemented the fixes in [app.js](app.js) and repeated the same cases against the revised code.

| Reproduction and original failure | Correction | Observed retest |
| --- | --- | --- |
| Submit whitespace while a previous search is pending. The old response replaced the warning. | Cancel the pending title search before returning the validation error. | PASS · The prompt to enter a title stayed visible. |
| Filter episodes when a name is null. The filter threw an exception. | Normalize missing names in `renderEpisodes` before rendering and filtering. | PASS · “Untitled episode” displayed and a nonmatching filter returned zero results. |
| Load a stored show list containing null. Reading its ID failed. | Validate stored shows, episode ID arrays and counts in `readLibrary`. | PASS · The watchlist opened without the invalid entry. |
| Mark ID 9 watched and refresh with only ID 11 available. The list still showed one watched. | Recompute the count from the last successful episode list in `updateProgress` and retain historical IDs. | PASS · Both views stopped reporting a watched episode. |
| Return an object instead of an episode list with HTTP 200. It looked like an empty season. | Require an array in `fetchFromTVmaze`. | PASS · An unexpected response produced an error. A real empty list retained the empty state. |

## Verification after the fixes

- **33/33 grouped checks passed** across two isolated test runs (27 + 6). Node 24.24 and jsdom 26.1 were installed or provided outside the project. The test runner loaded the HTML from disk, supplied fetch and simulated dialog methods. The browser checks below used native controls.
- Six live responses returned HTTP 200. Searches covered a nonexistent title, Law & Order and The Big Bang Theory. Both series-search cards matched the example response. Every season, episode number and title matched all 279 episodes for show 66. S03E07 matched the date, runtime, summary and image URL. All ten cast pairs matched. Four credits for person 8680 produced three other shows.
- Controlled simulations covered offline and timeout errors, HTTP 404, 429 and 503, invalid JSON, empty lists, missing metadata, image failure, numeric ordering, special characters, repeated credits, retry, overlapping requests and unavailable or malformed storage. No live rate limit was deliberately triggered.
- Browser checks used the actual app over loopback HTTP. The initial workflow covered Enter and button search, cast navigation, season controls, back navigation and watched progress. After the redesign, Codex opened the 2007 show, filtered to S03E07, captured the displayed result and verified saved progress after reload at phone width. Test entries were removed.

## Repeat audit · eb9a8ed · before public release

Codex repeated the exact prompt below at the repository root in a separate read-only phase. It did not execute the app, change files, commit or push during the inspection.

1. **Confirmed issues** — No outstanding publication blocker in the files. The working tree was clean. All 12 intended files were tracked, including the screenshot and fonts. The README covered the required topics and all relative links resolved.
2. **Possible concerns** — A pattern scan of 16 distinct text versions across six commits found no apparent credentials, personal email addresses or private paths. Author and committer addresses used GitHub no-reply. The screenshot had no EXIF entries. These checks cannot rule out every sensitive value.
3. **Recommended action** — Publish the reviewed main branch and repeat the access check without credentials. No additional configuration example or package manifest was needed. Git ignored sample environment, dependency and log paths.
4. **Unverified during inspection** — Public access was still pending. Runtime behavior was checked separately.

## Publication and independent download · 19 December 2026

After the inspection, the reviewed version was pushed and the repository was made public. The [repository](https://github.com/philippgusak/TV-API-) and raw README both returned HTTP 200 without authentication. A fresh HTTPS clone with the credential helper disabled checked out `eb9a8ed` on main. The optional Python 3 server on port 8000 returned HTTP 200 for the page, script and stylesheet.

The public clone passed all 27 main checks and six follow-up checks with no reported DOM errors. All six live API requests returned HTTP 200 again. The clone remained clean. This entry records the outcome after publication.

## Remaining limits

The review covers this project only. The endpoint samples cannot establish the quality of every TVmaze record. Native double-click behavior and persistence across all browsers were not verified. File storage policies vary. The browser test used local HTTP. No earlier pre-publication audit is claimed.

## Mandatory prompt used for both inspections

```text
Audit this project for publication in a public GitHub repository.
Inspect project files, Git status, and tracked files where available.
Check for:
- Secrets, credentials, and personal or sensitive data.
- Files that should be excluded, including local configuration, caches,
  dependency folders, and generated files.
- Missing or unsuitable .gitignore rules.
- Missing dependencies, setup instructions, or configuration examples.
- A README covering purpose, data collection, persistence, user interaction,
  setup, learning, and limitations.
Do not print secret values, modify files, execute project code, commit,
or push.
Report:
1. Issues to resolve before publishing, with file locations.
2. Recommended improvements.
3. Steps to resolve each issue.
4. Anything you could not verify.
Distinguish confirmed issues from possible concerns. Finding no issues
does not prove the project is safe.
```

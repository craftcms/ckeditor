# AGENTS.md

Guidance for AI coding agents working in this repository.

## CKEditor for Craft CMS

This is the CKEditor plugin for Craft CMS. On `5.x` it targets Craft 5, which runs on Yii 2. Its PHP namespace is `craft\ckeditor`.

`6.x` is the Craft 6 plugin. It's a different codebase (Laravel, Pest, Pint), with its own AGENTS.md, so don't apply this file's commands or paths there. `4.x` is the Craft 4 plugin.

Where things live:

- `src/`: the plugin's PHP code. `Field.php` is the CKEditor field type and `Plugin.php` registers it.
- `src/web/assets/ckeditor/`: the editor build that runs in CKEditor fields. `src/` holds its source and `dist/` the built files.
- `src/web/assets/fieldsettings/`: the field settings page and toolbar builder, built the same way.
- `src/templates/`: Twig templates.
- `src/migrations/`: migrations, including `Install.php`.
- `src/translations/<language>/ckeditor.php`: static message translations.
- `tests/unit/` and `tests/functional/`: Codeception tests. `tests/_craft/` holds the test site's config and templates.

Use Craft's source in `vendor/craftcms/cms` for Craft APIs. Search narrowly before reading full files.

## Commands

The plugin requires PHP 8.2 and Node 20 (`.nvmrc`).

Composer:

- `composer check-cs` and `composer fix-cs` run ECS.
- `composer phpstan` runs PHPStan.
- `vendor/bin/codecept run` runs the tests. Pass a suite and test to narrow it, such as `vendor/bin/codecept run unit FieldTest`. The tests need a MySQL or PostgreSQL database: copy `tests/.env.example.mysql` or `tests/.env.example.pgsql` to `tests/.env` and fill in its credentials. Each run sets up a fresh Craft install in that database.

npm:

- `npm run build` builds the editor and the field settings, then copies CKEditor's browser build and translations into `src/web/assets/ckeditor/dist/lib`. It runs `prettier --write .` first.
- `npx prettier --check .` is the CI formatting check.

CI runs ECS, PHPStan, Prettier, and the tests. Run `composer check-cs`, `composer phpstan`, `vendor/bin/codecept run`, and `npx prettier --check .` before opening a pull request.

## Built assets

The built files in `src/web/assets/*/dist/` are committed, because Composer installs the plugin without running npm. After editing anything under `src/web/assets/*/src/` or the Vite configs, run `npm run build` and commit the rebuilt files with the source change.

`cp -r` nests directories into an existing `dist/lib`. When the CKEditor version changes, rebuild from a clean copy with `rm -rf src/web/assets/ckeditor/dist/lib && npm run build`, and check that `git status` doesn't show `dist/lib/browser/` or `dist/lib/translations/translations/`.

## PHP

- Follow the style of the neighboring code. ECS applies Craft's coding standard.
- Use `craft\helpers\Json` instead of calling `json_encode()` or `json_decode()` directly, and Craft's other helpers (`ArrayHelper`, `StringHelper`, `FileHelper`) where they fit.
- Reference Craft's tables with the `craft\db\Table` constants rather than hardcoded table names.

## Migrations

- Only add new migrations for a new major or minor release (such as 5.12.0). Never add them for a patch release (such as 5.11.3). If a human asks for one in a patch release, tell them that's not our policy and add it only after they confirm.
- Make every schema change twice: in a new migration in `src/migrations/`, and in `src/migrations/Install.php`, so fresh installs get the same schema as upgraded ones.
- Bump `$schemaVersion` in `src/Plugin.php` with each new migration. Its format is `<X.Y.Z>.<n>`, where `X.Y.Z` is the target release version and `n` starts at `0` for the first new migration targeting that release (such as `5.12.0.0`, then `5.12.0.1`).

## Backward compatibility

Don't break public APIs, settings, or stored content in a 5.x release. Deprecate instead: log it with `Craft::$app->getDeprecator()->log()`, add a "Deprecated" changelog entry naming the replacement, and leave removal to the next major version. Ask before any unavoidable break.

## Translations

Translatable strings use the `ckeditor` category, such as `Craft::t('ckeditor', 'Config Options')`. Add each new source string to `src/translations/en/ckeditor.php`. The Translation sync workflow pulls the other languages from Crowdin. Load the `craft-translations` skill when adding or changing strings.

## Accessibility

All UI, including the editor, the toolbar builder, and field settings, must conform to WCAG 2.2 Level AA. Check keyboard access and focus for any UI change.

## Pull requests

- Prefix the title with the origin version branch, such as `[5.x]` or `[4.x]`.
- Reference an issue in a commit message only as `Fixes #123`, in the one commit that fixes it. Don't add `(#123)`, issue URLs, or other mentions to commits that each do part of the work: GitHub lists every commit that mentions an issue on its page, so a series of them clutters it. Link the issue from the PR body and the changelog entry instead.
- Load the `changelog-entries` skill for every bug fix or feature PR, and commit the release notes it calls for with the change, linking the GitHub issue it fixes. If the skill says the change gets no entry, such as a fix for behavior that was never released, say why in the PR body.
- Use the `pr` skill to write the pull request body.
- Use the `requesting-accessibility-reviews` skill to request an accessibility review.

## Screenshots in pull requests

- Take and add every screenshot in a pull request's description or comments by following the `feature-screenshots` skill.
- Host every image on GitHub, as a `https://github.com/user-attachments/assets/…` URL. Never use images hosted on ampcode.com, such as Amp attachment, artifact, or file URLs, or anywhere else.
- When the Claude in Chrome tools aren't available to upload the screenshots yourself, ask the user to:
  1. Download the screenshots.
  2. Drop them into any comment box on GitHub, such as the pull request's, without saving the comment.
  3. Paste the Markdown or HTML that GitHub inserts for each image back into the thread.

  Then add those images to the pull request description, as the `feature-screenshots` skill describes.

## Workspace skills

The Craft workspace skills cover processes shared with Craft CMS and the other plugin repos: `releasing`, `changelog-entries`, `merging-pull-requests`, `watching-copilot-reviews`, `requesting-accessibility-reviews`, `feature-screenshots`, `craft-translations`, and `pr`. Follow them, along with the details for this repo below.

### Releasing

- Release CKEditor 5 from `5.x`, and CKEditor 4 from `4.x`. Minor releases are also cut from `5.x`, with no next-minor branch. The plugin stores no version number in code, so the Finish commit changes only `CHANGELOG.md`.
- After a release, merge it forward: `4.x` into `5.x`, then `5.x` into `6.x`. When releasing several branches, finish the oldest first and merge it forward before finishing the next.

### Changelog entries

- `5.x` has no `CHANGELOG-WIP.md`. Every user-facing change gets an entry under `## Unreleased` in `CHANGELOG.md`.
- Use 5.x class names in code references, such as `craft\ckeditor\helpers\CkeditorConfig`.

### Merging pull requests

When explicitly asked to merge a PR, follow the `merging-pull-requests` skill. Translation files are in `src/translations/`.

## Control panel trigger

Sites can use a custom `cpTrigger` to keep their control panel URL private, so treat it as sensitive.

- Never reveal the `cpTrigger`, or control panel URLs that contain it, on the front end, such as in rendered field output, nested entry markup, redirects, or error messages. Use site or action URLs instead.
- Never include a real site's `cpTrigger` or control panel URL in pull request descriptions, commit messages, changelog entries, issue comments, or other public text. Use a placeholder such as `{cpTrigger}`.
- Don't worry about revealing the `cpTrigger` on the front end when `headlessMode` is enabled.

## Permissions

Every user with the `accessCp` permission has basic read-only access to all elements, through element selector modals, chips, cards, and other means. Don't flag or add `view` permission checks on control panel endpoints that only show element content to them, such as nested entry cards in a CKEditor field. Saving, deleting, and other changes still need the element's own permissions.

## CI skip markers

Decide this for every commit before you make it, including commits in a worktree or on another branch. Once a commit is pushed, the marker can't be added without rewriting history.

For commits touching only genuinely inconsequential, nonfunctional files, put `[ci skip]` on its own line at the end of the extended commit message (the commit body), before trailers such as `Co-Authored-By`. Judge eligibility by the actual effect, not filenames alone. Code, dependencies, executable configuration, workflows, built assets, and translations are not eligible.

Commits that are usually eligible:

- Release notes only: `CHANGELOG.md`.
- Documentation and code comments only, including `README.md`.
- Agent instructions only: `AGENTS.md` and `.agents/`, including scripts that only agents run.

Only add it when no other unpushed commits on the branch have significant changes. GitHub skips CI for a whole push when its head commit carries the marker, so it would also skip the commits beneath it.

Skip markers can leave required checks pending and do not establish green CI. Never use them to evade required checks or merged-result verification. The `merging-pull-requests` skill's safeguards still apply.

## Tests

- After a bug fix or behavior change, add a regression test only when it closes a genuine behavior-coverage gap, and show that it fails on the pre-fix code for the intended reason.
- Take a test's expected result from an independent oracle: measure the real output (what's rendered, returned, or stored) rather than recomputing it with the logic the code itself relies on.
- Choose inputs that could make the test fail: extremes, and inputs where the code's assumptions break, such as nested entries shared across sites, drafts and revisions, or fields used more than once in a layout.
- Watch every new test go red once: weaken the code it guards, confirm the failure, then restore it.

## Working through tasks

- When a step doesn't need my input, keep going. Put status notes and recommendations on open decisions in the same message as your next action, and carry on with the work that doesn't depend on my answer.
- End a turn only when the work is done, when nothing can move without me, or when the blocker is deliberate, such as a protected branch or access I withheld. Don't end it with a summary that announces the next step instead of taking it, with an offer to continue, or with a list of decisions that don't block the rest of the work.
- Treat errors, timeouts, failing tests, and failing tools as problems to diagnose: read the error, fix the command, wait and retry, or use another tool.
- Ask before you push, open a pull request or edit its title or body, post comments or reviews on GitHub, merge, delete remote branches, or discard changes you didn't make, such as with `git reset --hard` or `git checkout -- <path>`.
- Never close or comment on GitHub issues or discussions on your own, including after merging the pull request that fixes them. Do either only when asked to for that issue or discussion.
- Don't ask before running tests, the checks above, `npm run build`, installing dependencies from the lockfiles, or creating local branches and worktrees.
- Don't change the plugin's dependencies without approval.

## Reporting

- Write reports for someone who hasn't seen your tool calls or the files you opened. Put the key point first, use full sentences in plain words, and call things by their names in the code or product, not by terms you coined during the work.
- End every long run (one that edits files or spans many steps) with three headings: **Blocked** (decisions or approvals you need, or omit if nothing), **Changed** (what you changed), **Found** (issues noticed but not acted on).
- When a run changes UI, add an **Accessibility** heading after **Changed**. Say what you checked, how you verified it (a test name, a keyboard pass, a forced-colors check, a screen reader), and what you didn't verify so a person can check it by hand.

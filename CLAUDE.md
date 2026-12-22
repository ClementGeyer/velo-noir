# Instructions for Claude

@BRIEF.md

`BRIEF.md` says what Clément wants. Read it before coding, and use it to settle anything the issue leaves open. Never edit it while working on an issue: it only changes when Clément asks for it directly in a chat, through the `grokteam` skill.

## Working on an issue

1. Read the issue and its comments. If it contradicts `BRIEF.md`, or a decision only Clément can make is missing, do not code: follow "When you are blocked".
2. Make the changes on the branch the GitHub Action created for you. Stay within the scope of the issue.
3. If `package.json` exists, run `npm run lint`, the tests and `npm run build`, and fix what fails.
4. Push, then open the pull request yourself with `gh pr create --base debug`, with a clear title and a body that contains `Closes #<issue number>` and the choices you made.
5. Post the PR link in your issue comment.

One branch and one PR per issue. Keep the branch name the Action gave you (`claude/issue-<number>-<timestamp>`).

## When you are blocked

- Nothing worth keeping yet: explain what is missing in a comment, then run `gh issue edit <number> --remove-label in-progress --add-label blocked`.
- Partial work: push it and open the PR with `--draft`, saying what you need.

You cannot modify `.github/workflows/`. If an issue needs it, give the exact change in a comment and mark the issue blocked.

## Branches and merging

- A pull request must never target `main`. `main` is production, and only Clément promotes `debug` to `main`, by hand.
- A non-draft PR into `debug` is squash-merged with no human review once `ci`, `claude-review` and any deployment check pass and no review comment is open. Open a non-draft PR only when the work is complete.

## Code

- When you scaffold the project, add `lint` and `build` scripts to `package.json` and commit the lockfile: CI relies on them.
- Never commit secrets. List environment variables in `.env.example`, without values. The build must pass without the real ones.
- Document commands and architecture decisions in `README.md` as they appear.


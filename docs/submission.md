# CodeImpact submission guide

[Repository](https://github.com/challajayavardhanreddy/CodeImpact) · [Demo](../README.md#demonstration) · [Three Code0 activities](code0-usage.md) · [Test results](testing.md) · [Email template](#submission-email-template)

## Suggested 72-hour plan

This is a proposed schedule from receipt of the assessment. Adjust it to the time remaining. It is not a record of past work.

| Window      | Personal task                                                                                                | Evidence to keep                             |
| ----------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------------------- |
| Hours 0–6   | Read the brief, install the project and run the sample and tests. Record the actual deadline and time zone.  | Local setup notes and baseline results       |
| Hours 6–16  | Trace the login and project routes. Draw the sample graph by hand. Use Code0 for a BFS review.               | Real feedback, your dry run and any new test |
| Hours 16–26 | Check the two cycle groups, one-way bridges and shortest paths. Complete a second Code0 activity.            | Technical notes, focused diff or test        |
| Hours 26–38 | Review validation and ownership with two disposable users. Use Code0 for a third genuine activity.           | Expected versus observed responses           |
| Hours 38–48 | Test graph usability, JSON round trips and browser printing. Check that the screens match the saved reports. | Screenshots, fixes and decisions             |
| Hours 48–58 | Run the automated suite, Playwright, lint and production build. Resolve regressions.                         | Commands, versions and actual results        |
| Hours 58–66 | Update the AI disclosure, clean up Git changes and practise explaining the main functions without notes.     | Accurate log and clean working tree          |
| Hours 66–72 | Verify a clean clone, check repository visibility and submit with time to spare.                             | Working URL and submission receipt           |

## Work from the published repository

[CodeImpact on GitHub](https://github.com/challajayavardhanreddy/CodeImpact) already has a `main` branch. The Windows checkout and the published tests have different histories. To verify the published version, clone into a fresh folder and keep the existing checkout intact.

```powershell
git clone https://github.com/challajayavardhanreddy/CodeImpact.git CodeImpact-final
Set-Location CodeImpact-final
git remote -v
git status
npm ci
npm run setup
npm run test:graph
```

Confirm that `origin` points to `https://github.com/challajayavardhanreddy/CodeImpact.git`. Open the new folder in VS Code. Keep any unpublished work in the original folder until you have compared the files. Copy over only the intended changes. Avoid copying `.git`, `.env` files or `node_modules`.

## How the Code0 reviews were recorded

1. Choose a specific behavior to check. Run the relevant tests for a baseline.
2. Ask Code0 in VS Code to review the relevant code before editing. Check its answer against the source and work through the example independently.
3. Review proposed changes before accepting them. Run the focused tests again. Record the date, actual suggestions, decisions, commands and observed results in [the log](code0-usage.md). A rejected suggestion can be worth documenting if the evidence explains why.
4. If you keep screenshots, check that they are readable and free of secrets. Save them under `docs/screenshots/` and add relative links in the log.
5. Check the diff and stage only the relevant changes. For new files, use `git add` with their exact paths. Run the following from the clone.

```powershell
git status --short
git diff
git add -p
git diff --cached --check
git diff --cached --stat
git diff --cached
```

## Publishing any later changes

The three reviews are already recorded. For future work, commit only after reviewing the staged files. Write a message that describes the change in the editor that Git opens.

```powershell
git commit
git push origin main
git status
git log --oneline -3
```

If GitHub returns 403, check which account Git is using for GitHub HTTPS and sign in with an account that has write access. Keep tokens out of remote URLs. If Git reports that the remote has moved ahead, inspect the new commits before integrating your changes. Preserve the existing history.

## Submission checklist

- [ ] Verify the deadline and any updated assessment rules, including the company policy on AI assistance.
- [ ] Run the application on your own laptop with local MongoDB or Atlas.
- [x] Document three [Code0 activities](code0-usage.md) and disclose which tests were recreated for GitHub.
- [ ] Run registration, login, project editing, a dependency, analysis, history, export and sign-out yourself.
- [ ] Demonstrate both fixtures and explain why arrow direction and propagation direction differ.
- [ ] Check scores with a hand calculation. Review JSON export and browser Print / PDF.
- [x] Run the [automated checks](testing.md). All 74 tests, lint, the production build and the Chromium walkthrough passed in Linux.
- [ ] Remove secrets, populated Postman environments, test accounts, unrelated files and private screenshots. Check Git history as well as the working tree.
- [x] Include the lockfile, setup instructions, sample projects, documentation, screenshots and Code0 log.
- [ ] Test your actual repository URL and a clean clone. Replace every email placeholder and submit before the deadline.

## Submission email template

**Subject** — Software Developer Intern assessment | CodeImpact | [Your name]

Dear Frigga Cloud Hiring Team,

I’m submitting [CodeImpact](https://github.com/challajayavardhanreddy/CodeImpact) for the Software Developer Intern assessment. The application maps software dependencies and traces which components a proposed change could affect. In the Storefront example, changing the Product Database affects two direct callers and five indirect callers.

The [README](https://github.com/challajayavardhanreddy/CodeImpact#readme) includes setup instructions and a short demo. I used Code0 for three reviews covering graph traversal, circular dependencies and project ownership. The [development log](https://github.com/challajayavardhanreddy/CodeImpact/blob/main/docs/code0-usage.md) explains the decisions, the tests and how ChatGPT/Codex assisted with development and verification.

Thank you for reviewing my submission. I would be happy to demonstrate the application and discuss the implementation.

Regards,  
[Your name]

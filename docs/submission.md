# Assessment handoff

## Suggested 72-hour plan

This is a proposed schedule from receipt of the assessment. Adjust it to the time remaining. It is not a record of past work.

| Window      | Personal task                                                                                                    | Evidence to keep                             |
| ----------- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| Hours 0–6   | Read the brief, install the project and run the sample and tests. Record the actual deadline and time zone.      | Local setup notes and baseline results       |
| Hours 6–16  | Trace the login and project routes. Draw the sample graph by hand. Use Code0 for a BFS review.                   | Real feedback, your dry run and any new test |
| Hours 16–26 | Check the two cycle groups, one-way bridges and shortest paths. Complete a second Code0 activity.                | Technical notes, focused diff or test        |
| Hours 26–38 | Review validation and ownership with two disposable users. Use Code0 for a third genuine activity.               | Expected versus observed responses           |
| Hours 38–48 | Test graph usability, JSON round trips and browser printing. Complete a fourth or fifth review if it adds value. | Screenshots, fixes and decisions             |
| Hours 48–58 | Run the automated suite, Playwright, lint and production build. Resolve regressions.                             | Commands, versions and actual results        |
| Hours 58–66 | Update the AI disclosure, clean up Git changes and practise explaining the main functions without notes.         | Accurate log and clean working tree          |
| Hours 66–72 | Verify a clean clone, check repository visibility and submit with time to spare.                                 | Working URL and submission receipt           |

## Work from the published repository

[CodeImpact on GitHub](https://github.com/challajayavardhanreddy/CodeImpact) already has a `main` branch. The local Git history started from the ZIP differs from the published history. To keep the original folder intact, start in a parent directory and clone into a new folder. Git sets `origin` automatically.

```powershell
git clone https://github.com/challajayavardhanreddy/CodeImpact.git CodeImpact-review
Set-Location CodeImpact-review
git remote -v
git status
npm ci
npm run setup
npm run test:graph
```

Confirm that `origin` points to `https://github.com/challajayavardhanreddy/CodeImpact.git`. Open the new folder in VS Code. Keep any unpublished work in the original folder until you have compared the files. Copy over only the intended changes. Avoid copying `.git`, `.env` files or `node_modules`.

## Record a Code0 review

1. Open the [planned reviews](code0-usage.md#planned-reviews). Choose one activity and run its listed tests for a baseline.
2. Use the Code0 extension in VS Code to ask the listed question. Check its answer against the source and work through the example independently.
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

## Publish a follow-up commit

Choose a message that describes the actual change. For example, the following fits a documentation-only review of circular groups. Use it once the review is complete and the correct files are staged.

```powershell
git commit -m "docs: record Code0 review of circular dependency groups"
git push origin main
git status
git log --oneline -3
```

If GitHub returns 403, check which account Git is using for GitHub HTTPS and sign in with an account that has write access. Keep tokens out of remote URLs. If Git reports that the remote has moved ahead, inspect the new commits before integrating your changes. Preserve the existing history.

## Submission checklist

- [ ] Verify the deadline and any updated assessment rules, including the company policy on AI assistance.
- [ ] Run the application on your own laptop with local MongoDB or Atlas.
- [ ] Complete and record 3–5 genuine Code0 activities. Update the README AI disclosure and leave no invented outcomes.
- [ ] Run registration, login, project editing, a dependency, analysis, history, export and sign-out yourself.
- [ ] Demonstrate both fixtures and explain why arrow direction and propagation direction differ.
- [ ] Check scores with a hand calculation. Review JSON export and browser Print / PDF.
- [ ] Run `npm test`, `npm run lint`, `npm run build` and, where available, `npm run test:browser`. Record any skipped checks accurately.
- [ ] Remove secrets, populated Postman environments, test accounts, unrelated files and private screenshots. Check Git history as well as the working tree.
- [ ] Confirm the repository contains the lockfile, setup instructions, examples, documentation, real screenshots and log.
- [ ] Test your actual repository URL and a clean clone. Replace every email placeholder and submit before the deadline.

## Submission email template

**Subject** — Software Developer Intern assessment | CodeImpact | [Your name]

Dear Frigga Cloud Hiring Team,

Please find my CodeImpact submission for the Software Developer Intern assessment. The application maps dependencies, traces affected callers and explains change risk through saved reports.

[CodeImpact repository](https://github.com/challajayavardhanreddy/CodeImpact)

The README includes setup and demonstration steps. The documentation covers the algorithms, test results, limitations and AI-assisted development record.

Thank you for reviewing my submission. I would be happy to demonstrate the application and discuss the implementation.

Regards,  
[Your name]  
[Your contact details]

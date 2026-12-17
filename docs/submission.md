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

## First local commit

The ZIP has no Git history. Use the following in the extracted root before starting personal work. Review what is staged and keep real data and secrets out. Adjust the commit message if the scope differs.

```powershell
git init -b main
git status --short
git check-ignore server/.env client/.env node_modules/ client/dist/
git add .
git diff --cached --stat
git diff --cached --name-only
git commit -m "Add ChatGPT-assisted CodeImpact baseline with MERN app and tests"
```

## Meaningful follow-up commits

Use the [Code0 workflow](code0-usage.md). Work on one real improvement at a time. Review `git diff`, stage the relevant changes with `git add -p` and use `git add path/to/new-file` for new files. Run the appropriate tests before committing. Examples to adapt only if that work actually happens include the following.

- `test: verify normalized names across Unicode variants`
- `fix: keep the selected caller visible after resizing the graph`
- `docs: record verified Code0 findings and rejected changes`

Do not split the starter artificially to simulate a longer history. A reviewed suggestion can be rejected with a documented technical reason.

## Publish to GitHub

Sign in to GitHub and create an empty public repository named CodeImpact if public submission is permitted. Leave the initial README, license and .gitignore unchecked. Replace YOUR_USERNAME with your actual GitHub username. Run these commands after completing the project, verifying the log and committing the intended files.

```powershell
git status
git log --oneline
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/CodeImpact.git
git remote -v
git push -u origin main
```

If a remote already exists, inspect `git remote -v` before changing it. Use GitHub's sign-in prompt. Never put a token in a remote URL. Open the repository signed out to check public access. If the company requires a private submission instead, follow its access instructions. Clone into another directory and repeat the setup and test commands.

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

[Insert verified GitHub repository URL]

The README includes setup and demonstration steps. The documentation covers the algorithms, test results, limitations and AI-assisted development record.

Thank you for reviewing my submission. I would be happy to demonstrate the application and discuss the implementation.

Regards,  
[Your name]  
[Your contact details]

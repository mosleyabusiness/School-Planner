# Campus Planner

A calm, no-frills calendar for college assignments, projects, and exams — with automation templates so you don't have to manually plan out every step of every assignment.

No build tools, no frameworks, no sign-up. It's three files (`index.html`, `style.css`, `script.js`) that run entirely in the browser. Your data is saved in your browser's local storage — nothing is sent to a server.

## What it does

- **Calendar tab** — month view of everything due, color-coded by type (assignment / project / exam / personal). Click any day to see and check off what's on it.
- **Add Item tab** — add something once with a due date and a template, and the app back-fills the whole schedule for you (e.g., pick "Essay / Paper" and it adds an outline reminder, a draft reminder, and a proofread reminder automatically, all counted backward from your due date).
- **Templates tab** — five built-in templates (Essay, Problem Set, Group Project, Exam, Reading/Discussion Post). Add your own for anything recurring in your specific classes (lab reports, weekly quizzes, whatever your semester runs on).

## Run it locally

No installation needed. Just open `index.html` in a browser, or serve the folder:

```bash
# from inside the project folder
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Deploy it for free with GitHub Pages

1. Create a new GitHub repository (public works best for the free tier) and push these three files to it:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Campus Planner"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO-NAME.git
   git push -u origin main
   ```
2. On GitHub, go to your repo's **Settings → Pages**.
3. Under "Build and deployment," set **Source** to **Deploy from a branch**.
4. Set **Branch** to `main` and folder to `/ (root)`, then **Save**.
5. GitHub will give you a live URL, usually:
   ```
   https://YOUR-USERNAME.github.io/YOUR-REPO-NAME/
   ```
   It can take a minute or two to go live the first time.

That's it — no build step, no `npm install`, nothing to configure. Any time you push changes to `main`, the live site updates automatically within a minute or so.

## A note on data

Because everything is saved in your browser's local storage:
- Your calendar is tied to the browser and device you're using — it won't automatically sync between your laptop and phone.
- Clearing your browser's site data/cookies will clear your calendar too.
- If you want it available on multiple devices, bookmark the same GitHub Pages URL on each device and re-enter your items, or extend the app to sync with a backend later — the code is small and readable enough to build on.

## Customizing

- **Colors and fonts** live at the top of `style.css` under `:root` — change the hex values there to re-theme the whole app.
- **Built-in templates** live in `script.js` under `DEFAULT_TEMPLATES` — edit, remove, or add to that list before deploying if you want different defaults for your own workflow.

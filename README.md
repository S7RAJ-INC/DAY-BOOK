# Daybook

![Daybook dashboard preview with its animated moving watermark](./assets/daybook-preview.svg)

Daybook is a responsive internship task planner built with vanilla web technologies. Add, edit, complete, filter, and remove tasks while tracking progress by category.

Tasks are saved in the browser with `localStorage`. The list starts empty and contains only tasks entered by the user.

## Tech stack

- **HTML5** for page structure
- **CSS3** for responsive styling, purple-and-silver visuals, and the animated background
- **Vanilla JavaScript** for task management and rendering
- **Browser `localStorage`** for task persistence
- **Cloudflare Workers and Wrangler** for local development and optional hosting
- **npm** for managing Wrangler

## Requirements and dependencies

- **Node.js 22.12.0 or newer** and **npm**. Wrangler is the only project dependency; install it with `npm install`.
- A modern browser such as Chrome, Edge, Firefox, or Safari. The app uses native browser features, including `localStorage` and the HTML dialog element.
- An internet connection is needed to install npm dependencies.
- A **Cloudflare account** is only needed to deploy the app. Running it locally does not require Cloudflare login.

There are no frontend frameworks or runtime npm dependencies.

## Run locally

Run these commands from the project folder:

```sh
npm install
npm run dev -- --ip 0.0.0.0
```

Open `http://localhost:8787` in your browser. In Codespaces, open or forward port **8787** from the **Ports** panel. The same commands are listed in [RUN-COMMANDS.txt](./RUN-COMMANDS.txt).

Tasks persist across refreshes and server restarts in the same browser profile and at the same site address. A different browser, profile, port, or domain has separate storage. Clearing that site's browser data removes its tasks.

## Deploy to Cloudflare

```sh
npx wrangler login
npm run deploy
```

Cloudflare Workers serves the app files; task data remains in each visitor's browser and is not synced to Cloudflare or other devices.

## Project structure

```text
MIPL-D1/
├── public/
│   ├── app.js          # Task behavior and localStorage persistence
│   ├── index.html      # Main page and task dialog
│   └── styles.css      # Layout, responsive styles, and background animation
├── src/
│   └── index.js        # Worker entry point for static assets
├── .gitignore
├── package.json        # npm scripts and Wrangler dependency
├── package-lock.json
├── README.md
├── RUN-COMMANDS.txt    # Commands to install and run locally
└── wrangler.jsonc      # Worker and static asset configuration
```

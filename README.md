# Akshansh Kumar — portfolio workspace

A static, responsive portfolio designed for GitHub Pages, with an optional server-side AI endpoint. The chat uses a Gemini-backed API grounded in the public resume, with local resume-based answers as a fallback if the API is unavailable.

## Run locally

```sh
python3 -m http.server 8000
```

Open http://localhost:8000. Run `npm test` for the checks (Node.js 18+).

## Project structure

```text
api/                  Vercel chat endpoint
assets/styles/        Portfolio and print styles
src/app.js            Page rendering and browser interactions
src/lib/              Resume parsing, safe chat formatting, fallback answers, and GitHub stats
resume.md             Shared content for the site, print view, and AI
public/               Public social images
legacy/terminal/      Archived terminal-era code (not used by the live site)
tests/                Automated checks
index.html, config.js GitHub Pages entry point and public configuration
```

## Deploy the frontend

The existing GitHub Actions workflow publishes the repository to GitHub Pages when changes reach `main`, preserving `https://akshanshkmr.github.io/`. The site reads `resume.md` as its source of portfolio content. Project summaries and navigation are in `src/app.js`.

## Optional AI chat on Vercel

The deployed site uses a separate Vercel project for the API. To deploy another instance, deploy this repository as a Vercel project and configure the following **server-side** environment variables (never put secrets in `config.js`):

- `GEMINI_API_KEY`: a new Gemini API key. Revoke the key previously embedded in the repository; removing it from source does not revoke it.
- `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` (or Vercel integration variables `KV_REST_API_URL` and `KV_REST_API_TOKEN`): REST credentials for an Upstash Redis database. The endpoint requires Redis and fails closed if it is unavailable. It uses an atomic global counter to cap calls at 100 per UTC day, including failed model calls.

The API accepts requests from the GitHub Pages origin and `http://localhost:8000`. Once the endpoint is deployed and tested, set `window.PORTFOLIO_CHAT_API` in `config.js` to its HTTPS URL, such as `https://your-project.vercel.app/api/chat`, and republish GitHub Pages. Do not enable it without checking model-provider billing and quotas. The global cap is a cost ceiling, not user authentication or per-user abuse prevention; add provider-level quotas and platform rate limiting for public production traffic. Origin checks alone are not an access control.

Questions are sent to the configured API and model provider when AI chat is enabled. The endpoint sends the public resume and a limited recent conversation history as grounding context, returns plain text, does not retain conversation history, and does not log questions itself. Provider/platform retention policies still apply. No Supabase database is required for this version.

The profile avatar uses LinkedIn's signed CDN image URL from `config.js`, which can expire or stop working; initials are displayed if it fails. Refresh that URL when LinkedIn changes or expires it.

# DEV/CARD — GitHub Engineering Telemetry & Stack Studio

An asymmetric, engineering-blueprint GitHub profile analyzer built with HTML5, CSS3, and vanilla JavaScript (`async/await` + GitHub REST API v3).

## Features
- **Sticky Command Rail & Dossier:** Fetches live GitHub avatar, bio, followers, public repos, star-per-repo impact, and computes a developer archetype (`FULL-STACK CRAFTER`, `POLYGLOT BUILDER`, `OPEN-SOURCE ARCHITECT`, etc.).
- **Live Public Activity Pulse:** Streams recent commits, repo creations, and pull requests from `/users/{username}/events/public`.
- **Language Topology & Origin Ratio:** Plots an SVG donut chart of primary languages across non-forked repositories alongside an original-vs-forked repository meter.
- **Career Radar (Company & Stack Matcher):** Scores active languages and repository topics against real engineering teams (Vercel, Stripe, Postman, Razorpay, Hugging Face, Cloudflare, Linear, JPMorgan Chase).
- **Head-to-Head VS Mode:** Compare two GitHub handles side by side across repositories, followers, stars, and account tenure.
- **Export & Share Tools:** Download a 900×460 PNG developer card via HTML5 Canvas, copy a Markdown summary table for a GitHub profile README, or share direct links via `?user=<handle>`.
- **Resilient Error Handling & Caching:** Uses `sessionStorage` caching (10-minute TTL) and displays diagnostic banners for nonexistent usernames (`ERR_404`), hourly rate limits (`ERR_403_RATE_LIMIT` with reset time), and network errors.

## How to Run Locally
1. Clone the repository:
   ```bash
   git clone [https://github.com/shruti836/AscentLabs_DevCard.git](https://github.com/shruti836/AscentLabs_DevCard.git)
   cd AscentLabs_DevCard
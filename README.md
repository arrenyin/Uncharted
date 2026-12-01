# Uncharted

**A daily geography game where the obvious answer loses.**

Every day you get 5 prompts, like *"Flag has a crescent moon"* or *"Its money is called a dinar."* Drop a pin on any country that fits. Right answers score more the fewer other players picked them, so Germany gets you a few points and Liechtenstein gets you all of them.

Same prompts for everyone, every day. About a minute to play.

---

## How to play

1. Read the prompt. It's about something you can't see on the map: languages, money, flags, capitals or country names.
2. Spin the globe and drop a pin on a country that fits. You have **30 seconds**.
3. Lock it in. Your rank depends on how many other players picked the same country.

| Rank | Stars | Players who picked it | Points |
| --- | --- | --- | --- |
| 💎 Uncharted | ★★★★★ | Nobody else | 100 |
| 🟪 Genius | ★★★★ | Under 4% | 85+ |
| 🟦 Clever | ★★★ | 4% to 12% | 60+ |
| 🟩 Solid | ★★ | 12% to 30% | 24+ |
| 🟨 Obvious | ★ | 30% or more | 5+ |
| ⬛ Wrong or too slow | none | none | 0 |

Points for a right answer = 100 × (1 − share)⁴, where the share is the fraction of players who picked that country. The best possible day is 500.

Until enough people have played a prompt, rarity is estimated from how well-known each country is. Real picks take over as players come in.

## Features

- **3D globe** you can drag, pinch and zoom, with all 197 countries and every small island
- **Daily challenge** with the same 5 prompts for everyone, plus unlimited practice rounds
- **Rarity scoring** driven by real players' picks
- **Fun fact** about every country you get right
- **End screen** with your 5 pins on the globe, every valid answer, the leaderboard and a shareable result
- **Streaks and a passport** tracking every country you've ever gotten right
- Works on phone and desktop, in light and dark mode
- No sign-up: players just pick a nickname for the leaderboard
- Feedback button on every screen, readable from a private link
- Players can report answers they think are wrong from the end screen; reports are tallied for review

## Tech

- Plain HTML, CSS and JavaScript in one page, no build step
- [D3](https://d3js.org) orthographic projection drawn on canvas, with [TopoJSON](https://github.com/topojson/topojson) map data
- Three map detail levels, so the globe stays smooth while moving and sharp when it stops
- Vercel serverless functions in `api/` with [Upstash Redis](https://upstash.com) for picks and the leaderboard, called over its REST API with no npm dependencies

## Project structure

```
index.html          the whole game
countries.json      197 countries: names, capitals, languages, currencies, flags
facts.json          a fun fact for every country
world*.json         map shapes at high, medium and low detail
isles.json          full-detail shapes for small and island countries
api/day.js          GET  today's pick counts, player count and leaderboard
api/pick.js         POST one right answer (counted once per player per prompt)
api/score.js        POST a final score and nickname, returns the leaderboard
api/feedback.js     POST player feedback; GET feedback and answer reports with your FEEDBACK_KEY
api/report.js       POST a report that an answer should or shouldn't count
api/_redis.js       shared Redis helpers and input checks
```

## Run it locally

The game runs from any static server. Without the database it still plays, and just skips the leaderboard:

```bash
npx serve .
```

To run it with the API, use the Vercel CLI after linking the project and its Redis database:

```bash
npx vercel dev
```

## Deploy your own

See [DEPLOY.md](DEPLOY.md) for a click-by-click guide. You need a free GitHub account, a free Vercel account and the free Upstash Redis plan, and it takes about 10 minutes.

The API reads `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`, or the `KV_REST_API_URL` and `KV_REST_API_TOKEN` names that Vercel's integration may add. Each day's data expires after 35 days. Set `FEEDBACK_KEY` to read feedback at `/api/feedback?key=...`.

## Credits

- Country data from [mledoze/countries](https://github.com/mledoze/countries), licensed under the [Open Database License (ODbL)](https://opendatacommons.org/licenses/odbl/1.0/)
- Map shapes from [world-atlas](https://github.com/topojson/world-atlas) (ISC), built from [Natural Earth](https://www.naturalearthdata.com) public-domain data
- Flags from [flag-icons](https://github.com/lipis/flag-icons) (MIT)
- [D3](https://github.com/d3/d3) and [topojson-client](https://github.com/topojson/topojson-client) (ISC)
- Fonts: [Archivo](https://fonts.google.com/specimen/Archivo) and [Space Mono](https://fonts.google.com/specimen/Space+Mono) (SIL Open Font License)

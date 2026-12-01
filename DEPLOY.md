# Deploying Uncharted

Step-by-step guide to putting Uncharted online with Vercel and a free Upstash Redis database.

## What's in here

| File | What it is |
| --- | --- |
| `index.html` | The whole game |
| `countries.json`, `facts.json` | Country data, flags and fun facts |
| `world.json`, `world-mid.json`, `world-lo.json`, `isles.json` | Map shapes at different detail levels |
| `api/` | The small server: saves picks, scores, the leaderboard and feedback |
| `package.json` | Tells Vercel the server code uses modern JavaScript |

## Put it online with Vercel (about 10 minutes, all free)

### 1. Put the files on GitHub

1. Make a free account at github.com if you don't have one.
2. Click **+** (top right), then **New repository**. Name it `uncharted` and click **Create repository**.
3. On the next page, click **uploading an existing file**.
4. Drag in **everything inside** the `uncharted` folder, including the `api` folder. Don't drag the folder itself.
5. Click **Commit changes**.

### 2. Deploy it on Vercel

1. Go to vercel.com and sign up with **Continue with GitHub**.
2. Click **Add New…**, then **Project**, then **Import** next to `uncharted`.
3. Leave every setting as it is (Framework Preset: **Other**) and click **Deploy**.
4. When it finishes you get a link like `uncharted-yourname.vercel.app`. The game already works there. Only the leaderboard is missing.

### 3. Add the free database (for rarity and the leaderboard)

1. In your Vercel project, open the **Storage** tab.
2. Click **Create Database**, pick **Upstash for Redis** (it may say **Redis**), and choose the **Free** plan.
3. When it asks which project to connect, pick `uncharted`, leave all environments ticked and keep the default name prefix.
4. Go to the **Deployments** tab, click **⋯** on the newest deployment, then **Redeploy**. The database only switches on after a fresh deploy.

### 4. Check it works

Open your link. Under the Play button the home screen should say **"Same prompts for everyone today"**, or **"N players have finished today"** once people have played. If it says **"Couldn't reach the scoreboard"**, the database isn't connected yet, so redo step 3, including the redeploy.

## Reading player feedback

Players can send feedback from the speech-bubble button at the top of every screen, and report wrong answers on the end screen. To read both:

1. In your Vercel project, go to **Settings**, then **Environment Variables**.
2. Add one named `FEEDBACK_KEY`. For the value, make up a long password only you know.
3. Redeploy (**Deployments**, then **⋯**, then **Redeploy**).
4. Open `https://YOUR-SITE.vercel.app/api/feedback?key=YOUR-PASSWORD` to see the latest 200 messages.

The same page lists **answer reports** at the top. On the end screen, players can say a listed answer shouldn't count or that a missing country should. Each report shows how many players sent it. Nothing changes in the game until you update the answer lists.

You can also see them in the Upstash dashboard: open your database's **Data Browser** and look at the `feedback` key.

## Changing things later

Edit a file on GitHub (click it, then the pencil icon) and commit. Vercel redeploys automatically within a minute.

## Limits on the free database

- 500,000 database actions a month. One game uses about 40, so that's roughly 12,000 games a month.
- Each day's data is deleted automatically after 35 days, so storage stays tiny.

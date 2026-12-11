MoodReel

Movie recommendations based on how you feel, across Netflix, Prime Video, Hulu, Disney+ and Paramount+.

Pick a mood or describe it in your own words ("tired after exams, want something cozy"), choose whether you want films that match your mood or lift it, and filter by the streaming services you have. MoodReel returns ranked picks with a match score, poster artwork and a short reason for each.

Features
Mood input: nine mood chips, plus free-text mood detection
Match or lift: "Match my mood" finds films that fit how you feel; "Lift my mood" steers sad, angry or anxious moods toward uplifting or calming films
Streaming filters: Netflix, Prime Video, Hulu, Disney+ and Paramount+, each with its own brand color
Personalization: titles saved to My List (stored in your browser) improve future recommendations
More like this: similar titles for any movie
Posters for every title: real TMDB posters when configured, designed fallback posters otherwise
Streaming-style interface: hero banner, scrolling rows, detail view, responsive layout, keyboard focus and reduced-motion support
API safeguards: input validation and rate limiting
Optional Python service: mood detection from text or a face photo
Tests: unit tests for the recommender and poster generator
Tech stack
Layer	Technology
Frontend and API	Next.js (App Router), React, TypeScript
Recommendation engine	TypeScript (lib/recommender.ts)
Posters	TMDB API, with generated SVG fallback
Optional emotion service	Python, FastAPI, VADER, DeepFace
Testing	Vitest
Hosting	Vercel
Getting started

Requirements: Node.js 18.18 or newer.

bash
npm install
npm run dev

Open http://localhost:3000.

Other commands:

bash
npm test          # run unit tests
npm run lint      # type check
npm run build     # production build
How recommendations work
Your selected moods and any moods detected in your text are combined.
With Lift my mood, each mood is mapped to target moods (for example, sad maps to happy, calm and nostalgic).
Every movie is scored:
With a mood: 0.55 × mood match + 0.20 × taste similarity + 0.20 × rating + 0.05 × recency
Without a mood: 0.70 × rating + 0.20 × taste similarity + 0.10 × recency
Taste similarity is the cosine similarity between a movie's genre and mood tags and the titles you saved to My List.
Results are filtered by your chosen streaming services and sorted by score.
Posters

Each movie's poster is served from /api/poster/<id> using the first option that works:

data/posters.json, which holds real TMDB poster paths
A live TMDB lookup, when TMDB_API_KEY is set
A generated poster in the movie's genre colors (no setup needed)

To download real posters once and ship them with the app:

Create a free account at themoviedb.org and request an API key under Settings, then API.
Copy your API Read Access Token.
Run the script from the project folder:
bash
# macOS / Linux
TMDB_API_KEY=your_token node scripts/fetch-posters.mjs

# Windows PowerShell
$env:TMDB_API_KEY="your_token"; node scripts/fetch-posters.mjs
Commit the generated data/posters.json and redeploy.

The app shows TMDB's required notice: This product uses the TMDB API but is not endorsed or certified by TMDB.

Deploy to Vercel
Push the project to GitHub.
In Vercel, choose Add New, then Project, and import the repository.
Add optional environment variables (see below).
Click Deploy, or run npx vercel --prod from the project folder.
Environment variables

Copy .env.example to .env.local for local use. All variables are optional.

Variable	Purpose
TMDB_API_KEY	Look up real posters live from TMDB
EMOTION_SERVICE_URL	Address of the Python emotion service
API
POST /api/recommend
json
{
  "text": "tired and stressed",
  "moods": ["calm"],
  "services": ["netflix", "disney"],
  "intent": "lift",
  "liked": ["coco"],
  "similarTo": "inception"
}

All fields are optional. intent is "match" or "lift". The response contains the final moods, the moods detected in your text, ranked results (each with a match percentage and reasons), and similar titles. Errors: 400 for invalid JSON and 429 after 60 requests per minute from one IP address.

GET /api/poster/{id}

Returns the poster image for a movie id (a redirect to a TMDB image, or a generated SVG). Returns 404 for unknown ids.

More detail is in docs/API.md.

Optional Python emotion service

Located in ml/. It adds text sentiment and facial emotion detection.

bash
cd ml
pip install -r requirements.txt
uvicorn emotion_api:app --port 8000
Endpoint	Input	Output
POST /emotion/text	{"text": "..."}	Detected mood and sentiment scores
POST /emotion/face	Image file	Detected facial emotion as a mood

Face detection also needs deepface, opencv-python-headless and numpy. Deploy the service to a host such as Render, Fly.io or Google Cloud Run, then set EMOTION_SERVICE_URL.

Project structure
app/
  page.tsx                  Main interface
  globals.css               Styles
  api/recommend/route.ts    Recommendation API
  api/poster/[id]/route.ts  Poster images
lib/
  data.ts                   Movie catalogue and streaming services
  recommender.ts            Mood detection, scoring, similarity
  poster.ts                 Generated poster artwork
data/posters.json           Real poster paths (filled by the script)
scripts/fetch-posters.mjs   One-time TMDB poster download
ml/                         Optional Python emotion service
tests/                      Unit tests
docs/                       Architecture and API notes
Known limitations
The catalogue has 33 sample titles, and which streaming service carries each one is illustrative, not live.
The rate limiter keeps counts in memory on each serverless instance. Use a shared store such as Upstash Redis for strict limits.
My List is saved in the browser only. There are no user accounts yet.
Roadmap
Import the full catalogue and live streaming availability from TMDB's watch-provider data into a database such as Postgres
User accounts with saved lists and ratings
A trained mood classifier based on movie descriptions and reviews
Collaborative filtering once there is enough user activity
Shared caching and rate limiting with Redis
Error monitoring and analytics
Credits

Movie images and data are provided by TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.
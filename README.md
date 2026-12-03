# Soundwave music streaming app

A full-stack MERN music player for audio you own or are authorized to stream. The player uses the HTML5 Audio API; it does not use Spotify's public API for full-length playback.

## Requirements

- Node.js 20.19 or newer and npm
- MongoDB locally or a MongoDB Atlas database
- Cloudinary credentials for uploading audio and cover images

## Run locally

1. Install the root workspace dependencies:

   ```sh
   npm install
   ```

2. Copy `backend/.env.example` to `backend/.env`. Set `MONGODB_URI`, a random `JWT_SECRET` with at least 32 characters, and your Cloudinary credentials. Keep this file private. The Cloudinary cloud name, API key, and API secret must all come from the same account; restart the backend after changing them. An `Invalid Signature` response means the configured credentials do not match.

3. Copy `frontend/.env.example` to `frontend/.env` for local development. Vite proxies `/api` requests to the backend at `http://localhost:5000`.

4. Open two terminals from the project root and run:

   ```sh
   npm run dev:backend
   ```

   ```sh
   npm run dev:frontend
   ```

   Open the Vite URL printed in the frontend terminal (normally `http://localhost:5173`).

5. Register a user account. To grant that account administrator permissions, run from the project root:

   ```sh
   npm run promote-admin -- user@example.com
   ```

   This command uses `backend/.env` and updates an existing user.

## Verify before deployment

From the project root, run:

```sh
npm run lint
npm test
npm run build
```

The backend tests use Node's built-in test runner. For browser tests, use a test account and audio that you are authorized to stream. The live API requires a reachable MongoDB instance and Cloudinary credentials.

## Continuous integration

The GitHub Actions workflow at `.github/workflows/ci.yml` runs on every push and pull request. It installs the locked dependencies, lints the frontend, runs the backend tests, and builds the frontend using Node.js 20.19. The workflow does not need MongoDB or Cloudinary credentials; it does not test live uploads or streaming.

## API reference and Postman tests

Import the [Soundwave Postman collection](./postman/Soundwave.postman_collection.json). Set its `baseUrl` collection variable to `http://localhost:5000/api`, and set `username`, `email`, and `password` to values not already registered. Postman stores the HTTP-only `authToken` cookie in its cookie jar; keep the requests on the same host so it is sent automatically.

Suggested test order:

1. Run **Health check**, **Register listener**, **Login**, **Get profile**, and **Update profile** in **Setup and authentication**.
2. Optionally run **Change password**. It updates the collection's `password` variable for later requests; choose a different `newPassword` when repeating this request.
3. Promote that account from the project root with `npm run promote-admin -- your-test-email@example.com`.
4. Run **Admin login** in **Admin setup and songs**, then upload an authorized full-length audio file and cover image. The test saves its ID as `songId`.
5. Run the catalog and discovery requests, then create a playlist. The collection saves its ID as `playlistId`; use it to test playlist, favourite, and recent-play requests.
6. Optional destructive requests are grouped separately. Set `targetUserId` to a different account before testing role changes or account deletion. Account deletion must not target the current or last administrator. Run **Logout** when finished.

For file requests, select the files in the Postman form-data editor after importing the collection. Use only audio and images you own or are authorized to upload and stream.

### Authentication

- `POST /api/auth/register` — JSON `{ "username": "listener01", "email": "listener@example.com", "password": "a-long-password" }`
- `POST /api/auth/login` — JSON `{ "email": "listener@example.com", "password": "a-long-password" }`; saves `authToken`
- `GET /api/auth/profile` — returns the signed-in user
- `POST /api/auth/logout` — clears `authToken`
- `PUT /api/auth/profile` — JSON `{ "username": "listener02", "email": "new@example.com", "currentPassword": "current-password" }`; current password is required to change profile details
- `PUT /api/auth/password` — JSON `{ "currentPassword": "current-password", "newPassword": "a-new-password" }`; new passwords must be at least eight characters

### Songs

- `GET /api/songs` — returns `{ "songs": [...] }`
- `GET /api/songs/:songId` — fetches one song
- `GET /api/songs/genres` — returns available genres
- `GET /api/songs/discovery` — sign-in required; returns trending songs, genre-based recommendations, and popular artists/albums
- `GET /api/songs/search?q=artist&genre=Pop` — searches by title, artist, album, and/or genre
- `POST /api/songs` — administrator only; audio is optional. Provide either an `audioFile` or a direct HTTPS `audioUrl` (never both) for in-app playback; without either, the song is an external-only listing. `title`, `artist`, `album`, `genre`, and cover art are also optional; missing title, artist, and genre default to `Untitled track`, `Unknown artist`, and `Uncategorized`. Optional `duration` may accompany an audio URL. Use either `coverFile` or a public HTTPS `coverImageUrl` for artwork. Optional `externalLinks` is a JSON array of up to 10 `{ "label": "Spotify", "url": "https://..." }` service links; each URL must use HTTPS. Spotify track links open in the official embedded player, where listeners press Play; they are not direct audio streams. The legacy `externalUrl` field is still accepted. The API stores supplied URLs without fetching them.
- `PUT /api/songs/:songId` — administrator only; multipart form with song text fields, optional `externalLinks` JSON to replace the service links, optional direct HTTPS `audioUrl`, and optional replacement `audioFile` and/or `coverFile`. `externalUrl` remains accepted for older clients.
- `DELETE /api/songs/:songId` — administrator only; permanently removes the song and its playlist, favourite, and recent-play references

### Playlists (sign-in required)

- `GET /api/playlists` — lists the current user's playlists
- `POST /api/playlists` — JSON `{ "name": "Evening mix", "description": "Optional description" }`
- `GET /api/playlists/:id` — gets an owned playlist and its songs
- `PUT /api/playlists/:id` — JSON with `name` and/or `description`
- `DELETE /api/playlists/:id` — deletes an owned playlist
- `POST /api/playlists/:id/songs` — JSON `{ "songId": "SONG_OBJECT_ID" }`
- `DELETE /api/playlists/:id/songs/:songId` — removes a song from an owned playlist

### Favourites and recent plays (sign-in required)

- `GET /api/favourites` — returns `{ "favourites": [...] }`
- `POST /api/favourites/:songId` — adds a song
- `DELETE /api/favourites/:songId` — removes a song
- `GET /api/recently-played` — returns up to 50 unique recent songs
- `POST /api/recently-played/:songId` — records a play and increments the song's play-start count; normally called when audio starts

### Admin

- `GET /api/admin/stats` — administrator only; returns total song and user counts
- `GET /api/admin/users?page=1&q=sanju` — administrator only; searches usernames and emails across users, returns pages of 25, and never returns password hashes. The optional `q` value is limited to 100 characters.
- `POST /api/admin/users` — administrator only; JSON `{ "username": "newadmin", "email": "admin@example.com", "password": "a-long-password" }`; creates an administrator account
- `PATCH /api/admin/users/:userId/role` — administrator only; JSON `{ "role": "user" }` or `{ "role": "admin" }`
- `DELETE /api/admin/users/:userId` — administrator only; permanently deletes the account and its owned playlists

For a basic Postman run: register, login, and confirm the cookie is saved; request the profile and songs; use a song ID to create a playlist and favourite; record a recent play; log out and confirm a protected request returns `401`. To test administration, promote an account, log in as that administrator, then list users and update a role. Song upload, replacement, and deletion require Cloudinary credentials.

Song deletion also removes references from users' favourites/recent plays and playlists. If Cloudinary cleanup fails, the API reports a cleanup warning; remove the remaining asset in Cloudinary. User deletion removes the user's playlists and account. Administrators cannot delete their own account, demote themselves, or remove the last administrator.

Discovery rankings use this app's own data: trending songs are ordered by recent play activity, artists and albums by total play starts, and recommendations by genres from a listener's favourites/recent plays. A play count records an audio start, not a completed listen; no Spotify API or third-party listening data is used.

## Deploy

### 1. Prepare MongoDB and Cloudinary

- Create a MongoDB Atlas database and allow connections from your backend host. Use the Atlas connection string as `MONGODB_URI`.
- Create a Cloudinary account and keep its cloud name, API key, and API secret private.
- Use a unique random `JWT_SECRET` of at least 32 characters. Never put backend secrets in the frontend environment.

### 2. Deploy the backend

The root `render.yaml` defines the backend as a Render Blueprint web service. In Render, create a new Blueprint from your GitHub repository and select this file. Render will install dependencies with `npm ci`, start the backend workspace, and check `/api/health`.

- Enter your MongoDB URI, Cloudinary values, and the exact Vercel frontend origin for `CLIENT_URL` when Render prompts for the unsynced variables. Do not commit these values to the repository.
- Render generates `JWT_SECRET`; the Blueprint sets `NODE_ENV=production` and `COOKIE_SAME_SITE=none` for the cross-site Vercel/Render setup. Production mode makes the authentication cookie `Secure`.
- If you do not know the Vercel origin yet, create the Vercel project first with a temporary API URL. Use its exact production origin for `CLIENT_URL`, then replace the temporary API URL with the Render URL and redeploy the frontend.
- Check `https://your-api-host/api/health` after deploy. This confirms the API process is reachable; data endpoints also require MongoDB.

For reliable cookie behavior, use a custom domain with frontend and API on the same site when possible. Some browsers restrict third-party cookies even when `SameSite=None` is set.

### 3. Deploy the frontend

For a static host such as Vercel:

- Set the project root to `frontend`.
- Build command: `npm run build`
- Output directory: `dist`
- Set `VITE_API_URL` to the backend API base URL, for example `https://your-api-host.example/api`.
- The included `frontend/vercel.json` rewrites client-side routes such as `/library` and `/search` to the Vite app entry point, so direct navigation and refreshes work.

Vite environment variables are embedded at build time. Rebuild after changing `VITE_API_URL`; never place Cloudinary secrets, the database URI, or `JWT_SECRET` in a `VITE_*` variable.

### 4. Create an administrator

After registering the intended admin user, run `npm run promote-admin -- user@example.com` in an environment that has the production `MONGODB_URI`. If your host does not provide a shell, run the command locally with the production URI configured securely, then remove that temporary environment value.

### 5. Production checklist

- Confirm registration, login, logout, protected routes, playlist/favourite changes, and recent plays.
- Upload and play an authorized full-length audio file.
- Check CORS uses the exact frontend origin and credentialed requests remain enabled.
- Verify HTTPS, secure cookies, storage permissions, and provider logs.
- Keep secrets in host environment settings, not in source control or frontend variables.
#   s a n j u u _ m u s i c  
 #   s a n j u u _ m u s i c  
 
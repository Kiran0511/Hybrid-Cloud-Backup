# Hybrid Cloud Backup

A secure hybrid cloud backup system using Nextcloud as private storage (primary), S3 as public backup (secondary), and Supabase for metadata. The project includes a browser-based UI with custom modals and an Express API that handles uploads, downloads, restoration, and health checks.

## Key features
- Upload files from browser UI with drag-and-drop or file dialog
- Files are encrypted using an external confidential module (HTTP service) before storage
- Primary storage is Nextcloud via WebDAV (private cloud)
- Secondary backup is AWS S3 (public backup); used for restoration if files are missing in Nextcloud
- Supabase stores file metadata and statuses
- Custom UI elements (alerts, confirms, loading modal) for consistent UX
- Health checks for confidential module, Nextcloud, S3, Supabase

## Architecture
- Browser UI (`views/index.html`) calls Express API endpoints.
- Express Server (`server.js`) mounts modular routes from `routes/` and controllers in `controllers/`.
- `utils/` contains integrations: `nextcloudUtil.js`, `s3Util.js`, `supabaseUtil.js`.
- Confidential encryption module runs separately on `http://localhost:5001` and provides `/encrypt` and `/decrypt` endpoints.

High-level data flow:
1. User uploads file from browser.
2. Server receives file and forwards raw buffer to confidential module for encryption.
3. Encrypted binary is uploaded to Nextcloud and metadata JSON is stored in  Supabase.
4. Encrypted binary is also uploaded to S3 as backup (buffer-based uploads).
5. Client fetches `/files` to get metadata enriched with `nextcloudExists`.
6. Download: server attempts to fetch file+metadata from Nextcloud and asks confidential module to decrypt then returns decrypted bytes.
7. If missing, client can call `/restore/:filename` which will fetch encrypted binary from S3 and re-populate Nextcloud.

## Endpoints
- GET `/` - Root info
- GET `/dashboard` - Serve web UI
- GET `/admin` - Serve admin UI
- POST `/upload` - Upload single file (`file` form field)
- GET `/files` - List files and statuses
- GET `/download/:filename` - Download decrypted file
- GET `/restore/:filename` - Restore file from S3 to Nextcloud
- GET `/health` - System health check

> Note: The restore endpoint is implemented as `GET /restore/:filename` but this is an action that modifies state; consider changing it to `POST` for semantics and safety.

## Installation & environment
1. Copy `.env.example` to `.env` and fill values (Nextcloud URL, credentials, S3 keys, Supabase URL/keys, PORT, etc).
2. Install dependencies:

```powershell
npm install
```

3. Start the confidential module (must be running on `http://localhost:5001`): implement or run the service that handles `/encrypt` and `/decrypt`.
4. Start the server:

```powershell
npm start
```

## Required environment variables
- NEXTCLOUD_BASE_URL (e.g. http://localhost:8080/remote.php/dav/files/<user>/private-storage)
- NEXTCLOUD_USER
- NEXTCLOUD_PASSWORD
- AWS_REGION
- AWS_ACCESS_KEY_ID
- AWS_SECRET_ACCESS_KEY
- S3_BUCKET_NAME
- SUPABASE_URL
- SUPABASE_KEY
- PORT (optional)

## Tools, libraries and workflows used
- Node.js + Express for the API server
- Multer for multipart/form handling (memoryStorage)
- Axios for HTTP calls (confidential module, Nextcloud where applicable)
- AWS SDK v3 for S3 interactions
- Supabase client in `utils/supabaseUtil.js` (metadata CRUD)
- Nextcloud integration via WebDAV implemented in `utils/nextcloudUtil.js`
- Tailwind CSS + Lucide icons for UI
- Custom modal components in `views/index.html` replace native alert/confirm

Development workflow notes
- The server runs locally (default port 3000).
- Confidential encryption module is required for encryption/decryption; the server will call `http://localhost:5001/encrypt` and `/decrypt`.
- Tests: none included; recommended to add unit tests for utilities and controllers.

## File map (important files)
- `server.js` - Express app bootstrap and route mounting
- `routes/` - Route definitions (uploadRoutes, filesRoutes, downloadRoutes, restoreRoutes, healthRoutes)
- `controllers/` - Business logic for each endpoint
  - `uploadController.js` - handles encryption and uploads
  - `downloadController.js` - handles downloads and decryption
  - `restoreController.js` - restores files from S3 to Nextcloud
  - `filesController.js` - lists files and checks cloud existence
  - `healthController.js` - checks system health
- `utils/nextcloudUtil.js` - WebDAV helpers (upload/download/check existence)
- `utils/s3Util.js` - S3 helpers (buffer-based upload/download)
- `utils/supabaseUtil.js` - metadata storage helpers
- `views/index.html` - Browser UI + scripts

## Troubleshooting
- If uploads fail, confirm the confidential module is running and reachable at `http://localhost:5001`.
- If Nextcloud connection fails, check environment variables and Nextcloud Docker logs.
- If S3 backups fail, verify AWS credentials and bucket permissions.

## Suggested next steps
- Change `/restore` to POST and update client accordingly.
- Add authentication (JWT) and protect API endpoints.
- Add unit and integration tests (supertest + jest) for controllers and utils.
- Stream uploads to Nextcloud to avoid holding large files in memory.
- Add CI pipeline for lint, test, and image build.

---

If you want, I can also:
- generate a PNG of the architecture diagram and add it to the repo,
- convert this README into a shorter quickstart and a separate developer doc,
- or implement route semantic fixes (change restore to POST and update client).

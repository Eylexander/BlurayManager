# Bluray Library Manager

[![CI](https://github.com/Eylexander/BlurayManager/actions/workflows/ci.yml/badge.svg)](https://github.com/Eylexander/BlurayManager/actions/workflows/ci.yml)
[![Docker](https://github.com/Eylexander/BlurayManager/actions/workflows/docker-publish.yml/badge.svg)](https://github.com/Eylexander/BlurayManager/actions/workflows/docker-publish.yml)

A self-hosted web app for keeping track of the Blu-rays you own. Movies and TV series stand on a shelf you can browse, with details filled in from TMDB.

![Homepage with a shelf of Blu-ray cases above the collection grid](docs/example.png)

## Features

### Collection

- Add movies and series by title, TMDB ID or IMDb ID. TMDB supplies the poster, backdrop, description, genres and director.
- Scan the barcode on a case with your camera, or scan several and add them together. Lookups go through UPCitemdb's free tier, which allows 100 a day.
- Track series season by season. Adding a series you already own only adds the missing seasons.
- Record purchase price and date, and label titles with your own colored tags.
- Search by title, or narrow it down with filters such as `director:David Yates year:2011`, `genre:`, `tag:` and `type:`.
- Import and export the collection as CSV.
- Set your Jellyfin server's URL to get a button on each title that searches for it there.

### Statistics

The statistics page shows total runtime, money spent, average rating and an estimate of the storage your discs would take up. It also breaks the collection down by genre and tag, and lists your top-rated, oldest and newest titles.

### Accounts

- JWT sign-in with four roles (see [User roles](#user-roles))
- Password reset by email, if SMTP is configured
- Theme (light, dark or system) and language saved per user
- In-app notifications when you add or remove a title

The interface is available in English (en-US) and French (fr-FR), including titles, descriptions and genres.

## Tech stack

| Part | Built with |
|------|------------|
| Backend | Go 1.26, Gin, MongoDB 7.0, golang-jwt |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| Frontend libraries | Zustand, next-intl, next-themes, Lucide, ZXing (barcode scanning) |
| Deployment | Docker Compose, with Nginx as the reverse proxy in production |

## Architecture

![Architecture](docs/architecture.png)

### Project structure

```
backend/
  ├── api/          # HTTP handlers and routes
  ├── controller/   # Business logic layer
  ├── datastore/    # Database abstraction
  ├── models/       # Data models
  ├── server/       # Routes and server setup
  ├── services/     # Email
  └── test/         # Tests

frontend/
  ├── src/
  │   ├── app/          # Next.js app router pages
  │   ├── components/   # React components
  │   ├── hooks/        # Custom React hooks
  │   ├── lib/          # Utilities and API client
  │   ├── store/        # Zustand state management
  │   └── types/        # TypeScript type definitions
  └── messages/         # i18n translation files

docker/
  ├── *.Dockerfile               # Container definitions
  ├── docker-compose.yml         # Development setup
  ├── docker-compose.prod.yml    # Production setup
  └── docker-compose.simple.yml  # MongoDB only
```

## Getting started

### Prerequisites

- Docker and Docker Compose
- A TMDB API key (get one at https://www.themoviedb.org/settings/api)
- SMTP credentials, if you want password reset emails

### Quick start with Docker Compose

1. Clone the repository:
```bash
git clone https://github.com/Eylexander/BlurayManager.git
cd BlurayManager
```

2. Create the environment file:
```bash
# Create .env file in docker root
cat > ./docker/.env << EOF
TMDB_API_KEY=your_tmdb_api_key_here
JWT_SECRET=your_secure_random_string_here

# Optional: Email configuration
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your_email@example.com
SMTP_PASSWORD=your_smtp_password
SMTP_FROM_ADDRESS=noreply@example.com
SMTP_FROM_NAME=Bluray Manager
EOF
```

3. Start the application:
```bash
cd docker

# Development mode, with hot reload
docker-compose up -d

# Production mode, using the published images
docker-compose -f docker-compose.prod.yml up -d
```

4. Open the setup page and create the first admin user:
   - Development: http://localhost:3000/auth/install (the API is on http://localhost:8080)
   - Production: http://localhost/auth/install

### Building the images

```bash
# Build both frontend and backend
./build.sh

# Build only backend
./build.sh -backend

# Build only frontend
./build.sh -frontend

# Build the development images
./build.sh -dev

# Build with no cache
./build.sh -nc

# Build and push to Docker Hub
./build.sh -push
```

## Configuration

### Environment variables

#### Backend

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `MONGODB_URI` | MongoDB connection string | No | `mongodb://localhost:27017` |
| `DB_NAME` | Database name (`DATABASE_NAME` is still accepted) | No | `bluray_manager` |
| `JWT_SECRET` | Secret for JWT signing; the server refuses to start without it | Yes | - |
| `TMDB_API_KEY` | TMDB API key; without it you cannot look up titles | Yes | - |
| `APP_URL` | Public URL of the app, used in password reset links | Recommended | request `Origin` |
| `CORS_ALLOWED_ORIGINS` | Comma-separated CORS allow-list (not needed behind the reverse proxy) | No | any origin |
| `PORT` | Server port | No | `8080` |
| `SMTP_HOST` | SMTP server host | No | - |
| `SMTP_PORT` | SMTP server port | No | `587` |
| `SMTP_USER` | SMTP username | No | - |
| `SMTP_PASSWORD` | SMTP password | No | - |
| `SMTP_FROM_ADDRESS` | From email address | No | `SMTP_USER` |
| `SMTP_FROM_NAME` | From name | No | `Bluray Manager` |

#### Frontend

Next.js reads this variable at build time. The Docker setups already handle it, so you only need a `frontend/.env` when you run the frontend outside Docker.

| Variable | Description | Default |
|----------|-------------|---------|
| `NEXT_PUBLIC_API_URL` | Backend API URL, e.g. `http://localhost:8080` | same origin as the frontend |

## Continuous integration

GitHub Actions workflows live in `.github/workflows/`:

- `ci.yml` runs on pull requests and non-`master` branches. It runs `gofmt`, `go vet`, `go test -race` and `golangci-lint` on the backend, and ESLint, `tsc`, a translation check and a production build on the frontend. Pull requests also build both Docker images.
- `docker-publish.yml` runs CI on pushes to `master`, then builds and pushes `eylexander/bluray-backend` / `eylexander/bluray-frontend` (`latest` and the commit SHA) for whichever side changed. It needs the `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` repository secrets.
- `auto-merge.yml` merges Dependabot's minor and patch updates once CI passes. Major versions wait for a review.

Dependabot keeps Go, npm, Docker and Actions dependencies up to date.

## User roles

| Role | Permissions |
|------|-------------|
| Admin | Everything, including users, tags and CSV import/export |
| Moderator | Add, edit, tag and delete any title |
| User | Browse the collection and statistics, change their own settings |
| Guest | Browse the collection; the shared guest account cannot change its credentials |

Public sign-up always creates a User. An admin can then grant a higher role.

## Contributing

Contributions are welcome:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development guidelines

- Format Go code with `gofmt`, and keep TypeScript in strict mode
- Write commit messages that say what changed
- Add tests for new features and update the documentation they affect

## License

[Eclipse Public License 2.0](LICENSE)

## Acknowledgments

- UI design inspired by [Jellyfin](https://jellyfin.org/)
- Movie metadata provided by [The Movie Database (TMDB)](https://www.themoviedb.org/)
- Icons from [Lucide](https://lucide.dev/)

## Support

Report bugs and ask questions on the [GitHub repository](https://github.com/Eylexander/BlurayManager).

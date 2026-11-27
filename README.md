# Sheikh Hamim Islam Raju — Portfolio

A personal portfolio for showcasing my projects, experience, skills, and background as a full-stack developer. It pairs an animated, responsive portfolio experience with a private admin dashboard, so project content can be managed without editing the site’s source.

## My specialties

- Full-stack web application development
- Responsive, interactive interfaces with React and Next.js
- Backend integrations, REST APIs, and database-driven features
- Clean architecture, usability, and performance-conscious development

## What makes it special

- **Distinct visual identity:** a dark, futuristic interface with emerald and cyan accents, a custom robot illustration, animated typography, scroll effects, and interactive project cards.
- **Content-managed projects:** projects are stored in MongoDB, with category filters, featured status, and custom ordering on the public site.
- **Private project dashboard:** an authenticated admin can create, edit, and delete projects through a purpose-built interface.
- **Managed project imagery:** Cloudinary handles image uploads. Uploads are signed on the server, validated, and cleaned up when no longer needed.
- **Thoughtful motion:** scroll reveals and hover details add polish, while reduced-motion preferences are respected.
- **Full-stack focus:** the portfolio brings together responsive UI, server-side data access, authentication, validation, and media management in one application.

## Tech stack

| Area | Technologies |
| --- | --- |
| Application | Next.js 16 (App Router), React 19, TypeScript |
| Styling and interaction | Tailwind CSS 4, custom CSS animations, browser APIs such as `IntersectionObserver` |
| Data | MongoDB |
| Authentication | Better Auth |
| Project images | Cloudinary |
| Icons and tooling | Lucide React, ESLint, npm |

## How it is built

The public homepage is a Next.js server-rendered route. It loads public project data from MongoDB and passes it to the interactive portfolio UI, which is organized into Home, About, Projects, Experience, Skills, and Contact sections.

The admin area lives under `/admin`. Better Auth handles sign-in, while server-side authorization protects admin pages and project operations. Project data is validated before it is saved through server actions. For project images, the browser uploads directly to Cloudinary using a short-lived signature from the server; the server verifies the resulting image before associating it with a project.

## Run locally

### Requirements

- Node.js with support for `--experimental-strip-types` (used by the admin provisioning script)
- npm
- A MongoDB database and Cloudinary account

### Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` using `.env.example` as a template and provide:
   - `MONGODB_URI` and `MONGODB_DB`
   - `BETTER_AUTH_SECRET` (at least 32 characters) and `BETTER_AUTH_URL` (use `http://localhost:3000` locally)
   - `ADMIN_EMAIL`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`

3. Start the development server:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

4. Provision the first admin account from an interactive terminal:

   ```bash
   npm run admin:provision
   ```

   The script prompts for the account details and password; do not pass credentials as command-line arguments.

## Useful commands

```bash
npm run dev       # Start the development server
npm run lint      # Run ESLint
npx tsc --noEmit  # Check TypeScript types
npm run build     # Create a production build
npm run start     # Serve the production build
```

## Project structure

- `app/page.tsx` — public homepage entry point
- `app/components/` — portfolio sections
- `app/portfolio-shell.tsx` — interactive portfolio layout and navigation
- `app/admin/` — admin dashboard, forms, and project actions
- `app/api/` — authentication and Cloudinary endpoints
- `lib/projects/` — project types, validation, queries, and MongoDB repository
- `lib/` — authentication, database, environment, and Cloudinary integrations
- `scripts/provision-admin.mts` — one-time interactive admin provisioning

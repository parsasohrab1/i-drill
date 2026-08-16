FROM node:22-slim

WORKDIR /app

# Install dependencies first so this layer is cached across source changes.
# --legacy-peer-deps: package.json has react@^19 as a direct dependency but
# @testing-library/react@^14 (a devDependency, only used by the test suite,
# not this dev-server image) declares a peer on react@^18 - a pre-existing
# mismatch from an incomplete React 19 migration. `npm install` tolerates
# this; `npm ci`'s stricter resolution does not and fails outright with
# ERESOLVE.
COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps

# Copy the rest of the frontend source.
# VITE_API_URL / VITE_WS_URL: set (or left to their localhost:8001 source
# defaults) via docker-compose.yml's frontend service - the Vite dev
# server this image runs (below) reads them from the environment at
# startup, unlike a `vite build` static bundle.
COPY . .

# Runs the Vite dev server rather than a `vite build` production bundle:
# `npm run build` currently fails tsc type-checking (pre-existing debt from
# an incomplete @tanstack/react-query v4->v5 migration - see CI's "Frontend
# Build" job), which does not affect the dev server since it transpiles
# on the fly without a full type-check gate. Swap this back to a build +
# static server once that's fixed.
EXPOSE 3001
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "3001"]

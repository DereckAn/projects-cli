# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

`da-proj` is a CLI tool (published to npm as `da-proj`) that helps developers set up portfolio project metadata with automatic GitHub Actions sync. It generates a `.project-metadata.mdx` file with frontmatter, a GitHub Actions workflow that POSTs the metadata to a portfolio API on push, and helper files.

## Commands

```bash
# Run locally (development)
bun run dev

# Build a standalone binary
bun run build

# Run without installing (end users use this)
bunx da-proj --init
bunx da-proj --init --yes --from answers.json  # no prompts
bunx da-proj --secrets
bunx da-proj --push
bunx da-proj --pull
bunx da-proj --sync-status
bunx da-proj --setup-github-sync

# Publish to npm
bun run prepublishOnly  # runs build first
npm publish
```

`bun test` runs the tests in `test/` (the non-interactive init and the generated workflow).

## Architecture

The entry point is `src/index.ts`, which parses CLI args via `parseArgs` and routes to command handlers. All commands are in `src/commands/`.

**Commands:**
- `init.ts` — Interactive wizard (via `@inquirer/prompts`) that collects `ProjectMetadata` and writes four files: `.project-metadata.mdx`, `.github/workflows/sync-portfolio.yml`, `.project-schema.json`, and `proj-images/README.md` (plus an empty `proj-images/progress/` for `YYYY-MM-DD-<slug>.webp` screenshots). With `--yes --from <json>` it skips the prompts, never overwrites existing metadata, and exits 2 on bad answers
- `secrets.ts` — Manages portfolio API credentials via GitHub CLI (`gh secret set`); stores profiles in `~/.da-proj-config.json`
- `push.ts` / `pull.ts` — Upload/download `~/.da-proj-config.json` to a private GitHub repo for cross-device sync
- `sync-status.ts` — Compares local config against the GitHub-synced version
- `setup-github-sync.ts` — Creates/selects a private GitHub repo for config sync; saves to `~/.da-proj-github-config`
- `sync.ts` — Legacy sync command

**Generators** (`src/generators/`): Pure functions that return file content strings — `mdx.ts` builds the MDX frontmatter from `ProjectMetadata`, `workflow.ts` returns the GitHub Actions YAML, `schema.ts` returns JSON schema, `readme.ts` returns a README template.

**Utils:**
- `answers.ts` — Reads and validates the `--from` JSON (same fields as the frontmatter)
- `config.ts` — Read/write `~/.da-proj-config.json` (profiles: `{ name, portfolioUrl, apiKey }[]`)
- `github.ts` — All GitHub CLI (`gh`) interactions: secrets, repo management, file upload/download via GitHub API
- `github-config.ts` — Read/write `~/.da-proj-github-config` (GitHub sync repo pointer)
- `logger.ts` — ANSI color helpers and `log.{success,error,info,warn,title}`
- `version.ts` — Reads version from `package.json`, checks npm registry for updates on startup

**Key type:** `ProjectMetadata` in `src/types/index.ts` is the central data shape — all generators consume it.

## Runtime & Tooling

- Runtime: **Bun** (not Node). Use `bun` commands, not `node` or `npm`.
- TypeScript config: `moduleResolution: "bundler"`, strict mode, `bun-types`. Imports use `.js` extensions (resolved by Bun).
- The binary shebang is `#!/usr/bin/env bun`, so `src/index.ts` runs directly.
- Build output is a single compiled binary (`create-project-meta`) via `bun build --compile`.

## GitHub Sync Flow

1. User runs `--setup-github-sync` → creates/selects a private GitHub repo → saves `~/.da-proj-github-config`
2. `--push` reads `~/.da-proj-config.json`, base64-encodes it, and PUTs it to the repo via `gh api`
3. `--pull` downloads it and merges profiles into the local config
4. All GitHub API calls go through `gh` CLI (requires `gh auth login`)

## Portfolio Sync Flow

On `git push` to a project repo, the generated `.github/workflows/sync-portfolio.yml` runs, extracts the `.project-metadata.mdx` frontmatter using `gray-matter`, enriches it with `GITHUB_REPOSITORY` and `GITHUB_SHA`, and POSTs to `PORTFOLIO_API_URL/api/revalidate` with `Authorization: Bearer PORTFOLIO_API_KEY`. Any answer but 200 fails the run.

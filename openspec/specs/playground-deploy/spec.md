# playground-deploy Specification

## Purpose

Publishes the playground as a static site on GitHub Pages from the repository's default branch, only after the tests pass, so the hosted version always matches tested code.

## Requirements

### Requirement: Deploy on the default branch
A GitHub Actions workflow SHALL build and publish the playground to GitHub Pages on every push to the repository's default branch, and SHALL also be runnable manually. Pushes to other branches MUST NOT deploy.

#### Scenario: Push to the default branch
- **WHEN** a commit is pushed to the default branch
- **THEN** the workflow runs and publishes the built playground

#### Scenario: Push to a feature branch
- **WHEN** a commit is pushed to another branch
- **THEN** no deploy happens

### Requirement: Tests gate the deploy
The workflow SHALL run the unit tests, the registry check and the end-to-end tests before publishing. If any of them fails, it MUST NOT publish, and it SHALL keep the end-to-end test report as a downloadable artifact.

#### Scenario: Failing test
- **WHEN** an end-to-end test fails
- **THEN** nothing is published and the Playwright report is attached to the run

### Requirement: Reproducible toolchain
The workflow SHALL use the same pnpm version as the repository declares, install with the lockfile frozen, and use a Node version supported by the CLI and the playground.

#### Scenario: Lockfile out of date
- **WHEN** `package.json` and `pnpm-lock.yaml` disagree
- **THEN** the install step fails and nothing is published

### Requirement: Works from a sub-path
The built playground SHALL work when served from a sub-path such as `/ionic-presets/`, including the preview iframe, overlays and share links.

#### Scenario: Project site
- **WHEN** the build is served from `/ionic-presets/`
- **THEN** the playground loads, the preview renders, and a share link created there points at `/ionic-presets/`

### Requirement: One deploy at a time
Deploys SHALL NOT run concurrently. A newer run MUST be allowed to finish the deploy, and an in-progress deploy MUST NOT be cancelled halfway.

#### Scenario: Two quick pushes
- **WHEN** two commits are pushed to the default branch in quick succession
- **THEN** deploys run one after the other and the later commit ends up published

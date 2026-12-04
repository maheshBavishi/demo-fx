# FXLYF Next.js source

This is the editable source for the website. The [workspace guide](../README.md) explains how to open the captured preview on port 4173 and where to find each page.

## Start the source server

From this directory, use Node.js 22 and run:

```powershell
npm ci
npm run dev
```

Open [the source preview](http://localhost:3000/). The source and the captured preview are separate. The source uses release-mode copy by default.

## Read the code in order

1. [app/layout.tsx](app/layout.tsx) loads the shared styles and mounts the header, footer, and sitewide behavior.
2. [app/page.tsx](app/page.tsx) assembles the homepage. Other routes use `app/<url>/page.tsx`. Blog articles live one level below `app/blog/`.
3. `components/sections/` contains page sections. `components/layout/` contains the shared frame. `components/interactive/` and `components/forms/` handle interactive behavior.
4. `components/backgrounds/`, `styles/`, and `public/fx-bg/` contain the artwork and effects. `content/` contains structured site content. `lib/` contains shared rules and helpers.
5. `app/api/` contains the source app’s contact and newsletter endpoints. `tests/` contains the source project’s automated checks.

## Verify changes

```powershell
npm run typecheck
npm test
npm run lint
npm run build
```

`npm run build:original` and `npm run build:review` regenerate their respective build folders. See the [release boundary](docs/FXLYF-RELEASE-BOUNDARY.md) before building or shipping any captured content.

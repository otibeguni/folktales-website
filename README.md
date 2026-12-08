# Otibeguni - Folktales Website

This repository contains code of Otibeguni - Folktales Website, built with [Astro](https://astro.build/) and [Tailwind CSS](https://tailwindcss.com/).

## Prerequisites

Before starting, ensure you have the following installed:

- Node.js `v20.18.3` (Use the correct version via NVM)

- NVM (Node Version Manager - optional)

- npm

## Setting Up the Project

1. Install NVM and use the correct Node.js version:

   ```
   nvm install 20.18.3
   nvm use
   ```

2. Install dependencies using **npm**:

   ```
   npm install
   ```

3. Copy the example environment file:

   ```
   cp .env.example .env
   ```

4. Fill in the required values in the `.env` file.

5. Run the development server:

   ```
   npm run dev
   ```

6. Open [http://localhost:4321](http://localhost:4321) in your browser.

## Run Decap Server on localhost

To run the Decap server on localhost, use the following command:

```
npm run decap
```

## Collections

Collections are Markdown files in `src/content/storyCollections`. Each has a required `title`, an optional Markdown description, and any combination of four lists of slugs: `stories`, `topics`, `books`, and `source_texts`. Stories use their English route slug; the other lists use the corresponding content entry's slug. Lists may be omitted or empty, and their order is preserved within each type. Collection pages group members by type at `/collections/<slug>`; older `/stories/collection/<slug>` links redirect there. The content CLI accepts `collection` as an alias for `story-collection` and validates member references.

## Comic Authoring Workflow

To prepare a comic PDF into committed page images plus a JSON manifest:

```
npm run comic:prepare-pdf -- --slug <comic-slug> --input <path-to-pdf> --title "<comic title>"
```

To start the standalone comic authoring tool:

```
npm run comic:author
```

The authoring tool writes metadata to `src/data/comics/<comic-slug>.json` and reads page images from `public/images/comics/<comic-slug>/`.

## Deploying on Production

To deploy the application for production use, follow these command:

```
npm run build
```

## Releasing a New Version

To release a new version, and automatically generate changelogs, simply runs command below.

```
npm run release
```

## Commit Guidelines

All commits must follow the Conventional Commits format:

```
<type>: <description>
```

### Example:

```
feat: add OAuth login support
fix: resolve layout shift issue on homepage
```

## Documentation References

- [Astro](https://astro.build/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/)

### Local book helper

Run `npm run book:helper` and open http://localhost:4322. The helper uses `codex login` (sign in with ChatGPT), `pdftotext` and `pdftoppm` to analyze the PDF; review its suggestions before saving. Set the existing R2 credentials in `.env` as described in `.env.example`. Select a PDF; its first page is rendered as the cover when you upload and create the book Markdown. Commit and push the resulting file yourself. Analysis sends the filename, first-page image, and up to 30,000 characters of text from the first three pages to Codex, so books may need manual corrections. R2 uploads happen before the Markdown write; if a later operation fails, remove any partial objects in R2 before retrying. Choose Vintage illustration in the helper to select multiple images for the existing illustration gallery; they are converted to JPEG and uploaded one at a time, without AI analysis or Markdown files. The helper binds to localhost and does not publish the application.

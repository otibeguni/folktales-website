import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const repoRoot = process.cwd();
const cliPath = path.join(repoRoot, "tools", "content-cli", "cli.mjs");

async function writeFile(rootDir, relativePath, contents) {
  const filePath = path.join(rootDir, relativePath);
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, contents, "utf8");
}

async function makeFixture() {
  const rootDir = await fs.mkdtemp(path.join(os.tmpdir(), "content-cli-"));

  await writeFile(
    rootDir,
    "src/content/stories/en/forest-story.md",
    `---
title: Forest Story
language: en
---

The tiger walked through the moonlit forest and found an ancient shrine.
`,
  );

  await writeFile(
    rootDir,
    "src/content/stories/bn/forest-story.md",
    `---
title: Forest Story BN
language: bn
---

Bengali translation body.
`,
  );

  await writeFile(
    rootDir,
    "src/content/storyMetadata/forest-story.md",
    `---
category: Folktale
source_slug: moon-book
source_text_slug: forest-song
topic_slugs:
  - forest-topic
resource_slugs:
  - moon-resource
---
`,
  );

  await writeFile(
    rootDir,
    "src/content/topics/forest-topic.md",
    `---
slug: forest-topic
item: Forest Topic
category: Landscape
subtype: Forest
description: Sacred woodland topic.
---
`,
  );

  await writeFile(
    rootDir,
    "src/content/topics/river-topic.md",
    `---
slug: river-topic
item: River Topic
category: Landscape
subtype: River
description: River topic.
---
`,
  );

  await writeFile(
    rootDir,
    "src/content/topicRelations/located_in--forest-topic--river-topic.md",
    `---
slug: located_in--forest-topic--river-topic
source_topic_slug: forest-topic
target_topic_slug: river-topic
type: located_in
---
`,
  );

  await writeFile(
    rootDir,
    "src/content/resources/moon-resource.md",
    `---
slug: moon-resource
title: Moon Resource
url: https://example.com/moon
type: website
topic_slugs:
  - forest-topic
---
`,
  );

  await writeFile(
    rootDir,
    "src/content/books/moon-book.md",
    `---
slug: moon-book
name: Moon Book
author: Example Author
language: en
category: folklore
topic_slugs:
  - forest-topic
---
`,
  );

  await writeFile(
    rootDir,
    "src/content/sourceTexts/forest-song.md",
    `---
title: Forest Song
language: bn
source_book_slug: moon-book
work_slug: forest-song
story_slug: forest-story
order: 1
---

The source song remembers the moonlit forest.
`,
  );

  await writeFile(
    rootDir,
    "src/content/storyCollections/featured.md",
    `---
title: Featured
stories:
  - forest-story
---

This collection highlights the moonlit forest story.
`,
  );

  await writeFile(
    rootDir,
    "AGENTS.md",
    `# Local Repo Notes
`,
  );

  return rootDir;
}

async function runCli(rootDir, args, options = {}) {
  try {
    const result = await execFileAsync(
      process.execPath,
      [cliPath, ...args],
      {
        cwd: repoRoot,
        env: {
          ...process.env,
          CONTENT_CLI_ROOT: rootDir,
        },
        input: options.input,
      },
    );
    return {
      code: 0,
      stdout: result.stdout,
      stderr: result.stderr,
    };
  } catch (error) {
    return {
      code: error.code ?? 1,
      stdout: error.stdout || "",
      stderr: error.stderr || "",
    };
  }
}

test("list and get story resolve metadata", async () => {
  const rootDir = await makeFixture();
  const list = await runCli(rootDir, ["list", "stories", "--json"]);
  assert.equal(list.code, 0);
  const listed = JSON.parse(list.stdout);
  assert.equal(listed.length, 2);

  const get = await runCli(rootDir, ["get", "story", "forest-story", "--language", "en", "--json"]);
  const record = JSON.parse(get.stdout);
  assert.equal(record.metadata.category, "Folktale");
  assert.equal(record.links.sourceBook.slug, "moon-book");
  assert.equal(record.links.sourceText.slug, "forest-song");
});

test("search matches body text and ranks title/body hits", async () => {
  const rootDir = await makeFixture();
  const search = await runCli(rootDir, [
    "search",
    "stories",
    "--query",
    "moonlit forest",
    "--include-snippets",
    "--json",
  ]);
  assert.equal(search.code, 0);
  const results = JSON.parse(search.stdout);
  assert.equal(results[0].slug, "forest-story");
  assert.match(results[0].snippet, /moonlit forest/i);
});

test("validate reports broken references", async () => {
  const rootDir = await makeFixture();
  await writeFile(
    rootDir,
    "src/content/storyMetadata/broken.md",
    `---
category: Folktale
source_slug: missing-book
source_text_slug: missing-source-text
topic_slugs:
  - missing-topic
resource_slugs:
  - missing-resource
---
`,
  );
  await writeFile(
    rootDir,
    "src/content/sourceTexts/broken-source-text.md",
    `---
title: Broken Source Text
language: bn
source_book_slug: missing-book
work_slug: broken-source-text
story_slug: missing-story
---

Broken body.
`,
  );
  await writeFile(
    rootDir,
    "src/content/books/river-book.md",
    `---
slug: river-book
name: River Book
language: en
category: folklore
---
`,
  );
  await writeFile(
    rootDir,
    "src/content/sourceTexts/river-song.md",
    `---
title: River Song
language: bn
source_book_slug: river-book
work_slug: river-song
story_slug: forest-story
---

River body.
`,
  );
  await writeFile(
    rootDir,
    "src/content/storyMetadata/mismatched-source-text.md",
    `---
category: Folktale
source_slug: moon-book
source_text_slug: river-song
topic_slugs: []
resource_slugs: []
---
`,
  );
  await writeFile(
    rootDir,
    "src/content/topicRelations/located_in--forest-topic--missing-topic.md",
    `---
slug: located_in--forest-topic--missing-topic
source_topic_slug: forest-topic
target_topic_slug: missing-topic
type: located_in
---
`,
  );
  const validate = await runCli(rootDir, ["validate", "all", "--json"]);
  assert.equal(validate.code, 1);
  const issues = JSON.parse(validate.stdout);
  assert.ok(issues.some((issue) => issue.message.includes('Broken source_slug "missing-book"')));
  assert.ok(issues.some((issue) => issue.message.includes('Broken source_text_slug "missing-source-text"')));
  assert.ok(
    issues.some((issue) =>
      issue.message.includes(
        'source_text_slug "river-song" belongs to source_book_slug "river-book", not source_slug "moon-book"',
      ),
    ),
  );
  assert.ok(issues.some((issue) => issue.message.includes('Broken source_book_slug "missing-book"')));
  assert.ok(issues.some((issue) => issue.message.includes('Broken story_slug "missing-story"')));
  assert.ok(issues.some((issue) => issue.message.includes('Broken topic_slugs reference "missing-topic"')));
  assert.ok(issues.some((issue) => issue.message.includes('Broken target_topic_slug "missing-topic"')));
});

test("create and update local entries preserve body and patch arrays", async () => {
  const rootDir = await makeFixture();
  const create = await runCli(rootDir, [
    "create",
    "topic",
    "--slug",
    "lake-topic",
    "--item",
    "Lake Topic",
    "--category",
    "Landscape",
    "--subtype",
    "Wetland",
  ]);
  assert.equal(create.code, 0);

  const update = await runCli(rootDir, [
    "update",
    "book",
    "moon-book",
    "--add",
    "topic_slugs=lake-topic",
    "--set",
    "series_title=Moon Series",
    "--json",
  ]);
  const updated = JSON.parse(update.stdout);
  assert.deepEqual(updated.data.topic_slugs.sort(), ["forest-topic", "lake-topic"]);
  assert.equal(updated.data.series_title, "Moon Series");
});

test("update story can patch underlying metadata fields", async () => {
  const rootDir = await makeFixture();
  const update = await runCli(rootDir, [
    "update",
    "story",
    "forest-story",
    "--language",
    "en",
    "--set",
    "source_slug=moon-book",
    "--add",
    "topic_slugs=forest-topic",
    "--add",
    "resource_slugs=moon-resource",
    "--json",
  ]);
  assert.equal(update.code, 0);
  const updated = JSON.parse(update.stdout);
  assert.equal(updated.metadata.source_slug, "moon-book");
  assert.deepEqual(updated.metadata.topic_slugs, ["forest-topic"]);
  assert.deepEqual(updated.metadata.resource_slugs, ["moon-resource"]);
});

test("delete topic removes links from metadata, books, resources, and relations", async () => {
  const rootDir = await makeFixture();
  const topicPath = path.join(rootDir, "src/content/topics/forest-topic.md");
  const relationPath = path.join(
    rootDir,
    "src/content/topicRelations/located_in--forest-topic--river-topic.md",
  );

  const preview = await runCli(rootDir, ["delete", "topic", "forest-topic", "--dry-run", "--json"]);
  assert.equal(preview.code, 0, preview.stderr);
  const previewRecord = JSON.parse(preview.stdout);
  assert.equal(previewRecord.dryRun, true);
  assert.deepEqual(previewRecord.removedReferences.storyMetadata.map((ref) => ref.slug), ["forest-story"]);
  assert.deepEqual(previewRecord.removedReferences.books.map((ref) => ref.slug), ["moon-book"]);
  assert.deepEqual(previewRecord.removedReferences.resources.map((ref) => ref.slug), ["moon-resource"]);
  assert.deepEqual(
    previewRecord.removedReferences.topicRelations.map((ref) => ref.slug),
    ["located_in--forest-topic--river-topic"],
  );
  await fs.access(topicPath);
  await fs.access(relationPath);

  const removed = await runCli(rootDir, ["delete", "topic", "forest-topic", "--json"]);
  assert.equal(removed.code, 0, removed.stderr);
  const removedRecord = JSON.parse(removed.stdout);
  assert.equal(removedRecord.dryRun, false);

  await assert.rejects(fs.access(topicPath), { code: "ENOENT" });
  await assert.rejects(fs.access(relationPath), { code: "ENOENT" });

  for (const relativePath of [
    "src/content/storyMetadata/forest-story.md",
    "src/content/books/moon-book.md",
    "src/content/resources/moon-resource.md",
  ]) {
    const contents = await fs.readFile(path.join(rootDir, relativePath), "utf8");
    assert.doesNotMatch(contents, /forest-topic/);
  }

  const validate = await runCli(rootDir, ["validate", "all", "--json"]);
  assert.equal(validate.code, 0, validate.stdout);
});

test("delete rejects entity types it cannot cascade safely", async () => {
  const rootDir = await makeFixture();
  const result = await runCli(rootDir, ["delete", "story", "forest-story"]);
  assert.equal(result.code, 1);
  assert.match(result.stderr, /delete supports only topics and topic relations/);
});

test("story collection get and search include body and stories", async () => {
  const rootDir = await makeFixture();
  const get = await runCli(rootDir, ["get", "story-collection", "featured", "--json"]);
  const record = JSON.parse(get.stdout);
  assert.deepEqual(record.data.stories, ["forest-story"]);

  const search = await runCli(rootDir, [
    "search",
    "story-collections",
    "--query",
    "moonlit forest",
    "--json",
  ]);
  const results = JSON.parse(search.stdout);
  assert.equal(results[0].slug, "featured");
});

test("collections support and validate mixed members and topic removal", async () => {
  const rootDir = await makeFixture();
  const update = await runCli(rootDir, ["update", "collection", "featured", "--add", "topics=forest-topic", "--add", "books=moon-book", "--add", "source_texts=forest-song", "--json"]);
  assert.equal(update.code, 0, update.stderr);
  const related = await runCli(rootDir, ["related", "collection", "featured", "--json"]);
  assert.equal(related.code, 0, related.stderr);
  const record = JSON.parse(related.stdout);
  for (const entity of ["story", "topic", "book", "source-text"]) assert.ok(record.outbound.some((item) => item.entity === entity));
  const validate = await runCli(rootDir, ["validate", "collection", "--json"]);
  assert.equal(validate.code, 0, validate.stdout);
  const deleted = await runCli(rootDir, ["delete", "topic", "forest-topic", "--yes", "--json"]);
  assert.equal(deleted.code, 0, deleted.stderr);
  const file = await fs.readFile(path.join(rootDir, "src/content/storyCollections/featured.md"), "utf8");
  assert.doesNotMatch(file, /forest-topic/);
  const broken = await runCli(rootDir, ["update", "collection", "featured", "--add", "books=missing-book", "--json"]);
  assert.equal(broken.code, 0, broken.stderr);
  const invalid = await runCli(rootDir, ["validate", "collection", "--json"]);
  assert.equal(invalid.code, 1);
  assert.match(invalid.stdout, /Broken books reference/);
});

test("source text entity supports list, get, search, and related links", async () => {
  const rootDir = await makeFixture();

  const list = await runCli(rootDir, ["list", "source-texts", "--source-slug", "moon-book", "--json"]);
  assert.equal(list.code, 0);
  const sourceTexts = JSON.parse(list.stdout);
  assert.equal(sourceTexts.length, 1);
  assert.equal(sourceTexts[0].slug, "forest-song");
  assert.equal(sourceTexts[0].sourceBookSlug, "moon-book");

  const get = await runCli(rootDir, ["get", "source-text", "forest-song", "--json"]);
  assert.equal(get.code, 0);
  const sourceText = JSON.parse(get.stdout);
  assert.equal(sourceText.data.work_slug, "forest-song");

  const search = await runCli(rootDir, [
    "search",
    "source-text",
    "--query",
    "moonlit forest",
    "--include-snippets",
    "--json",
  ]);
  assert.equal(search.code, 0);
  const results = JSON.parse(search.stdout);
  assert.equal(results[0].slug, "forest-song");
  assert.match(results[0].snippet, /moonlit forest/i);

  const related = await runCli(rootDir, ["related", "source-text", "forest-song", "--json"]);
  assert.equal(related.code, 0);
  const relatedRecord = JSON.parse(related.stdout);
  assert.ok(relatedRecord.outbound.some((item) => item.entity === "book" && item.slug === "moon-book"));
  assert.ok(relatedRecord.inbound.some((item) => item.entity === "story" && item.slug === "forest-story"));
});

test("topic relation entity supports list/get and topic related includes typed lookups", async () => {
  const rootDir = await makeFixture();

  const list = await runCli(rootDir, ["list", "topic-relations", "--json"]);
  assert.equal(list.code, 0);
  const relations = JSON.parse(list.stdout);
  assert.equal(relations.length, 1);
  assert.equal(relations[0].type, "located_in");

  const get = await runCli(rootDir, [
    "get",
    "topic-relation",
    "located_in--forest-topic--river-topic",
    "--json",
  ]);
  assert.equal(get.code, 0);
  const relation = JSON.parse(get.stdout);
  assert.equal(relation.data.source_topic_slug, "forest-topic");
  assert.equal(relation.data.target_topic_slug, "river-topic");

  const related = await runCli(rootDir, ["related", "topic", "forest-topic", "--json"]);
  assert.equal(related.code, 0);
  const relatedRecord = JSON.parse(related.stdout);
  assert.ok(
    relatedRecord.outbound.some(
      (item) => item.slug === "river-topic" && item.detail === "Located in",
    ),
  );
});

test("relation slices use explicit place categories and subtypes and preserve directed edges", async () => {
  const rootDir = await makeFixture();
  await writeFile(rootDir, "src/content/topics/forest-topic.md", `---
slug: forest-topic
item: Forest Topic
category: Landscape
subtype: Forest
---
`);
  await writeFile(rootDir, "src/content/topicRelations/related_to--forest-topic--river-topic.md", `---
slug: related_to--forest-topic--river-topic
source_topic_slug: forest-topic
target_topic_slug: river-topic
type: related_to
---
`);
  const slice = async (end) => {
    const result = await runCli(rootDir, ["list", "topic-relation", `--${end}-category`, "Landscape", `--${end}-subtype`, "Forest", "--json"]);
    assert.equal(result.code, 0);
    return JSON.parse(result.stdout).map((relation) => [relation.type, relation.directed]);
  };

  assert.deepEqual(await slice("source"), [["located_in", true], ["related_to", false]]);
  assert.deepEqual(await slice("target"), [["related_to", false]]);
});

test("help includes tui usage", async () => {
  const rootDir = await makeFixture();
  const help = await runCli(rootDir, ["help"]);
  assert.equal(help.code, 0);
  assert.doesNotMatch(help.stdout, /content tui/);
  assert.doesNotMatch(help.stdout, /story-metadata/);
  assert.match(help.stdout, /source-text/);
  assert.match(help.stdout, /--min-topics/);
  assert.match(help.stdout, /--max-topics/);
});

test("list story filters by inclusive topic-count bounds", async () => {
  const rootDir = await makeFixture();

  // forest-story (fixture) has 1 topic; add a 0-topic and a 2-topic story.
  await writeFile(rootDir, "src/content/stories/en/zero-story.md", `---
title: Zero Story
language: en
---

No topics here.
`);
  await writeFile(rootDir, "src/content/storyMetadata/zero-story.md", `---
category: Folktale
topic_slugs: []
---
`);
  await writeFile(rootDir, "src/content/stories/en/two-story.md", `---
title: Two Story
language: en
---

Two topics here.
`);
  await writeFile(rootDir, "src/content/storyMetadata/two-story.md", `---
category: Folktale
topic_slugs:
  - forest-topic
  - river-topic
---
`);

  const slugsFor = async (args) => {
    const result = await runCli(rootDir, ["list", "story", ...args, "--json"]);
    assert.equal(result.code, 0, result.stderr);
    return JSON.parse(result.stdout).map((s) => `${s.slug}:${s.language}`).sort();
  };

  assert.deepEqual(await slugsFor(["--max-topics", "0"]), ["zero-story:en"]);
  assert.deepEqual(await slugsFor(["--max-topics", "1"]), [
    "forest-story:bn",
    "forest-story:en",
    "zero-story:en",
  ]);
  assert.deepEqual(await slugsFor(["--min-topics", "2"]), ["two-story:en"]);
  assert.deepEqual(await slugsFor(["--min-topics", "1", "--max-topics", "1"]), [
    "forest-story:bn",
    "forest-story:en",
  ]);
  assert.deepEqual(await slugsFor(["--max-topics", "1", "--language", "en"]), [
    "forest-story:en",
    "zero-story:en",
  ]);

  const bad = await runCli(rootDir, ["list", "story", "--max-topics", "abc", "--json"]);
  assert.equal(bad.code, 1);
  assert.match(bad.stderr, /--max-topics expects a non-negative integer/);

  const negative = await runCli(rootDir, ["list", "story", "--min-topics", "-1", "--json"]);
  assert.equal(negative.code, 1);
  assert.match(negative.stderr, /--min-topics expects a non-negative integer/);

  // Non-story entities ignore the topic-count flags.
  const topics = await runCli(rootDir, ["list", "topic", "--max-topics", "0", "--json"]);
  assert.equal(topics.code, 0);
  assert.equal(JSON.parse(topics.stdout).length, 2);
});

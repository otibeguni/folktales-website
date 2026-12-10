import assert from "node:assert/strict";
import test from "node:test";
import { getTopicCollectionCards } from "./topic-collection-cards.mjs";

const knownTopics = new Set(["first-topic", "second-topic"]);

const collection = (slug, data = {}) => ({
  slug,
  data: {
    title: "Example collection",
    description: "An example for the Topics page.",
    topics: ["first-topic", "second-topic", "unknown-topic"],
    stories: [],
    books: [],
    source_texts: [],
    ...data,
  },
});

test("shows topic-only collections and counts only resolved topics", () => {
  assert.deepEqual(getTopicCollectionCards([collection("topics-only")], knownTopics), [
    {
      slug: "topics-only",
      title: "Example collection",
      description: "An example for the Topics page.",
      count: 2,
    },
  ]);
});

test("hides mixed collections regardless of which non-topic content they contain", () => {
  for (const key of ["stories", "books", "source_texts"]) {
    assert.deepEqual(
      getTopicCollectionCards([collection("mixed", { [key]: ["unspecified-item"] })], knownTopics),
      [],
      key,
    );
  }
});

test("hides collections without a resolved topic", () => {
  const hidden = [
    collection("stories-only", { topics: [], stories: ["story"] }),
    collection("empty", { topics: [] }),
    collection("missing-topic", { topics: ["unknown-topic"] }),
  ];
  assert.deepEqual(getTopicCollectionCards(hidden, knownTopics), []);
});

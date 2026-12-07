import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveTopicPresentation } from './topic-presentation.mjs';

const topic = (slug, category, item = slug) => ({ slug, data: { category, item } });
const edge = (source, type, target) => ({ data: { source_topic_slug: source, type, target_topic_slug: target } });

test('pilot profile uses only incoming tradition edges and deduplicates destinations', () => {
  const topics = [topic('hinduism-religion', 'Tradition'), topic('z', 'Deity', 'Z'), topic('a', 'Deity', 'A'), topic('ritual', 'Tradition'), topic('other', 'Deity')];
  const relations = [edge('z', 'part_of_tradition', 'hinduism-religion'), edge('a', 'part_of_tradition', 'hinduism-religion'), edge('a', 'part_of_tradition', 'hinduism-religion'), edge('ritual', 'part_of_tradition', 'hinduism-religion'), edge('hinduism-religion', 'part_of_tradition', 'other'), edge('other', 'related_to', 'hinduism-religion')];
  const sections = resolveTopicPresentation('hinduism-religion', topics, relations);
  assert.deepEqual(sections.map((section) => section.title), ['Deities', 'Rituals and traditions']);
  assert.deepEqual(sections[0].items.map((item) => item.slug), ['a', 'z']);
  assert.deepEqual(resolveTopicPresentation('another-religion', topics, relations), []);
});

test('configured paths traverse only named steps and ignore missing destinations and cycles', () => {
  const topics = [topic('root', 'Group'), topic('religion', 'Tradition'), topic('deity', 'Deity')];
  const relations = [edge('root', 'related_to', 'religion'), edge('deity', 'part_of_tradition', 'religion'), edge('missing', 'part_of_tradition', 'religion'), edge('root', 'part_of_tradition', 'religion')];
  const profile = { sections: [{ title: 'Deities', categories: ['Deity'], paths: [[{ type: 'related_to', direction: 'outbound' }, { type: 'part_of_tradition', direction: 'inbound' }]] }] };
  assert.deepEqual(resolveTopicPresentation('root', topics, relations, profile)[0].items.map((item) => item.slug), ['deity']);
});


test('the religion profile is enabled for the selected topics with an appropriate Islam heading', () => {
  const topics = [topic('allah', 'Deity', 'Allah')];
  for (const slug of ['islam-religion', 'buddhism', 'sanamahism']) {
    const sections = resolveTopicPresentation(slug, topics, [edge('allah', 'part_of_tradition', slug)]);
    assert.equal(sections[0].title, slug === 'islam-religion' ? 'God' : 'Deities');
    assert.equal(sections[0].items[0].slug, 'allah');
  }
});

test('Khasi folklore profile groups explicit community and story figure relationships', () => {
  const topics = [topic('khasi', 'Group'), topic('sun', 'Deity'), topic('toad', 'Supernatural being'), topic('unrelated', 'Deity')];
  const relations = [edge('khasi', 'related_to', 'khasi-indigenous-traditions'), edge('sun', 'part_of_tradition', 'khasi-indigenous-traditions'), edge('toad', 'part_of_tradition', 'khasi-indigenous-traditions'), edge('unrelated', 'related_to', 'khasi-indigenous-traditions')];
  const sections = resolveTopicPresentation('khasi-indigenous-traditions', topics, relations);
  assert.deepEqual(sections.map((section) => section.title), ['Community', 'Deities in stories', 'Supernatural beings in stories']);
  assert.deepEqual(sections.map((section) => section.items[0].slug), ['khasi', 'sun', 'toad']);
});

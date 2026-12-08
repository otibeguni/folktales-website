import test from 'node:test';
import assert from 'node:assert/strict';
import { groupArchiveResources, groupStoryResources, presentResource } from './resource-presentation.mjs';

test('small collections show headings and retain unclassified resources', () => {
  const legacy = { title: 'Old link', type: 'website' };
  const groups = groupStoryResources([legacy, { title: 'Film', medium: 'video', resource_type: 'documentary' }]);
  assert.deepEqual(groups.map((group) => group.title), ['Places & living traditions', 'More resources']);
  assert.deepEqual(groups[1].items[0].details, []);
  assert.deepEqual(presentResource({ type: 'video' }).details, []);
  assert.deepEqual(groupStoryResources([{ title: 'Play', resource_type: 'stage_performance' }]).map((group) => group.title), ['Performances & adaptations']);
  assert.deepEqual(groupStoryResources([]), []);
});

test('archive groups every resource by its specific type and retains unknown types', () => {
  const groups = groupArchiveResources([
    { title: 'Film', resource_type: 'film_adaptation' },
    { title: 'Unclassified' },
    { title: 'Stage', resource_type: 'stage_performance' },
    { title: 'Future type', resource_type: 'new_type' },
  ]);
  assert.deepEqual(groups.map((group) => group.title), ['Film adaptation', 'Stage performance', 'More resources']);
  assert.deepEqual(groups.flatMap((group) => group.items.map((item) => item.title)), ['Film', 'Stage', 'Unclassified', 'Future type']);
  assert.deepEqual(groupArchiveResources([]), []);
});

test('story summaries have their own label and group', () => {
  const summary = { title: 'Pala summary', resource_type: 'story_summary', medium: 'video' };
  assert.deepEqual(presentResource(summary).details, ['Story summary', 'Video']);
  assert.equal(groupStoryResources([summary])[0].title, 'Story summaries');
  assert.equal(groupArchiveResources([summary])[0].title, 'Story summary');
});

test('larger collections group classified resources and retain unknown links once', () => {
  const groups = groupStoryResources([
    { title: 'Play', resource_type: 'stage_performance' },
    { title: 'Film', resource_type: 'documentary' },
    { title: 'Article', resource_type: 'academic_research' },
    { title: 'Unknown' },
  ]);
  assert.deepEqual(groups.map((group) => group.title), ['Performances & adaptations', 'Places & living traditions', 'Reading & perspectives', 'More resources']);
  assert.deepEqual(groups.flatMap((group) => group.items.map((item) => item.title)).sort(), ['Article', 'Film', 'Play', 'Unknown']);
});

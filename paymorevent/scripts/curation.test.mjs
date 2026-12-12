import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readdirSync, readFileSync} from 'node:fs';

const posts = new URL('../curation/', import.meta.url);
const images = new URL('../public/assets/img/curation/', import.meta.url);
const files = readdirSync(posts).filter(file => file.endsWith('.json'));
test('큐레이션에 발행할 글이 있다', () => assert.ok(files.length));
for (const file of files) test('큐레이션 글과 표지 검사 ' + file, () => {
  assert.match(file, /^[a-z0-9-]+\.json$/);
  const post = JSON.parse(readFileSync(new URL(file, posts), 'utf8'));
  const text = value => assert.ok(typeof value === 'string' && value.trim());
  function photo({image, alt}) {
    text(alt);
    assert.match(image, /^[a-z0-9_-]+\.(jpg|png|webp|svg|avif)$/i);
    assert.ok(existsSync(new URL(image, images)), image);
  }
  [post.title, post.category, post.lead].forEach(text);
  assert.equal(new Date(post.date).toISOString().slice(0, 10), post.date);
  photo(post.cover);
  assert.ok(post.sections.length);
  for (const section of post.sections) {
    text(section.heading);
    text(section.text);
    if (section.photo) photo(section.photo);
  }
  if (post.action) {
    assert.ok(['cards', 'calc', 'mine', 'events', 'cashback'].includes(post.action.tab));
    text(post.action.label);
  }
});

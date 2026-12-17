import { test } from 'node:test';
import assert from 'node:assert/strict';
import { timeline, projectRatio, percent, moveNode, stuck } from '../src/lib/model.js';

const n = (id, due, done, children = []) => ({ id, title: id, due, done, children });
const project = (mod) => ({
  start: '2026-11-01', deadline: '2027-03-01', createdAt: '2026-11-01',
  children: [n('a', '2026-12-01', true), n('m', '2026-12-15', mod), n('g', '2027-03-01', false, [n('1', '', true), n('2', '', false)])],
});

test('красный, пока просроченный этап не закрыт', () => {
  assert.equal(timeline(project(false), '2026-12-17').late[0].id, 'm');
  assert.equal(timeline(project(true), '2026-12-17').late.length, 0);
});
test('даты стоят пропорционально времени, человечек идёт по этапам', () => {
  const t = timeline(project(false), '2026-12-17');
  assert.equal(t.marks[0].at, 25);
  assert.ok(t.pos > 25 && t.pos < 100);
});
test('всё сделано = 100', () => {
  const p = project(true);
  p.children[2].children[1].done = true;
  assert.equal(timeline(p, '2026-12-17').pos, 100);
  assert.equal(percent(projectRatio(p)), 100);
});
test('пустой проект и проект без дедлайна', () => {
  assert.equal(projectRatio({ children: [] }), 0);
  assert.equal(timeline({ children: [] }), null);
  assert.equal(stuck({ children: [], createdAt: '2020-01-01' }), false);
});
test('перемещение внутри вложенного блока', () => {
  assert.deepEqual(moveNode(project(true).children, '2', -1)[2].children.map((c) => c.id), ['2', '1']);
});
import { ordered, limitFor, latestAfter, parentOf } from '../src/lib/model.js';

test('порядок по датам, без даты в конце', () => {
  assert.deepEqual(ordered([n('x', ''), n('b', '2027-02-01'), n('a', '2027-01-01')], true).map((c) => c.id), ['a', 'b', 'x']);
});
test('подзадача не позже задачи и проекта', () => {
  const p = project(false);
  assert.equal(limitFor(p, 'm'), '2026-12-15');
  assert.equal(limitFor(p, null), '2027-03-01');
  assert.equal(parentOf(p.children, '1'), 'g');
  assert.equal(parentOf(p.children, 'a'), null);
  assert.equal(latestAfter(p.children, '2026-12-10').id, 'g');
});
import { nearest, daysLeft } from '../src/lib/model.js';

test('ближайшие сроки берутся и из подзадач, сделанные пропускаются', () => {
  const p = { children: [n('t', '2027-03-15', false, [n('s', '2026-12-20', false), n('d', '2026-12-18', true)]), n('a', '2026-12-30', false), n('z', '2027-05-01', false)] };
  assert.deepEqual(nearest(p).map((x) => x.node.id), ['s', 'a', 't']);
  assert.equal(daysLeft('2026-12-20', '2026-12-17'), 3);
});

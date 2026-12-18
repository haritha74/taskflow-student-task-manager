import test from 'node:test';
import assert from 'node:assert/strict';
import { filterAndSortTasks, getTaskStats, getUpcomingTasks } from '../src/services/taskData.js';

const tasks = [
  { _id: '1', title: 'Biology notes', description: 'Cell division research', status: 'Pending', priority: 'High', category: 'Assignment', startBy: '2026-12-19', dueDate: '2026-12-23', createdAt: '2026-12-10' },
  { _id: '2', title: 'Math exam', description: '', status: 'In Progress', priority: 'Medium', category: 'Exam', dueDate: '2026-12-20', createdAt: '2026-12-12' },
  { _id: '3', title: 'History project', description: 'Read about trade', status: 'Completed', priority: 'Low', category: 'Project', dueDate: '2026-12-18', createdAt: '2026-12-11' }
];

test('dashboard statistics and completion percentage use the supplied task records', () => {
  assert.deepEqual(getTaskStats(tasks), { total: 3, completed: 1, pending: 1, progress: 1, completion: 33 });
  assert.deepEqual(getTaskStats([]), { total: 0, completed: 0, pending: 0, progress: 0, completion: 0 });
});
test('search matches title/description and category, status, and priority filters combine', () => {
  assert.deepEqual(filterAndSortTasks(tasks, { search: 'cell DIVISION' }).map((task) => task._id), ['1']);
  assert.deepEqual(filterAndSortTasks(tasks, { category: 'Exam', status: 'In Progress', priority: 'Medium' }).map((task) => task._id), ['2']);
  assert.deepEqual(filterAndSortTasks(tasks, { category: 'Personal' }), []);
});
test('sort options preserve due date and newest ordering', () => {
  assert.deepEqual(filterAndSortTasks(tasks).map((task) => task._id), ['3', '2', '1']);
  assert.deepEqual(filterAndSortTasks(tasks, { sort: 'Newest' }).map((task) => task._id), ['2', '3', '1']);
});
test('upcoming deadlines use start-by dates and exclude completed tasks', () => {
  const upcoming = getUpcomingTasks(tasks);
  assert.deepEqual(upcoming.map((task) => task._id), ['1', '2']);
  assert.equal(upcoming[0].nextDate, '2026-12-19');
  assert.equal(upcoming[0].nextLabel, 'Start by');
});

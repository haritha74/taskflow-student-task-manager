export const taskStatuses = ['Pending', 'In Progress', 'Completed'];
export const taskCategories = ['Assignment', 'Exam', 'Project', 'Personal'];

export function getTaskStats(tasks) {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.status === 'Completed').length;
  return { total, completed, pending: tasks.filter((task) => task.status === 'Pending').length, progress: tasks.filter((task) => task.status === 'In Progress').length, completion: total ? Math.round((completed / total) * 100) : 0 };
}

export function filterAndSortTasks(tasks, { search = '', status = 'All statuses', priority = 'All priorities', category = 'All categories', sort = 'Due date' } = {}) {
  const query = search.trim().toLowerCase();
  return tasks
    .filter((task) => (!query || `${task.title} ${task.description || ''}`.toLowerCase().includes(query))
      && (status === 'All statuses' || task.status === status)
      && (priority === 'All priorities' || task.priority === priority)
      && (category === 'All categories' || task.category === category))
    .sort((a, b) => sort === 'Newest' ? new Date(b.createdAt) - new Date(a.createdAt) : new Date(a.dueDate) - new Date(b.dueDate));
}

export function getUpcomingTasks(tasks, limit = 4) {
  return tasks.filter((task) => task.status !== 'Completed')
    .map((task) => ({ ...task, nextDate: task.status === 'Pending' && task.startBy ? task.startBy : task.dueDate, nextLabel: task.status === 'Pending' && task.startBy ? 'Start by' : 'Due' }))
    .sort((a, b) => new Date(a.nextDate) - new Date(b.nextDate)).slice(0, limit);
}

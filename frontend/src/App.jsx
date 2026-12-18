import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { BookOpen, CalendarDays, Check, CircleHelp, ClipboardList, Clock3, LayoutDashboard, ListTodo, LogOut, Menu, Plus, Search, Settings, Sparkles, Trash2, X } from 'lucide-react';
import { apiErrorMessage, activityService, taskService } from './services/tasks';
import { filterAndSortTasks, getTaskStats, getUpcomingTasks, taskCategories, taskStatuses } from './services/taskData';

const today = new Date().toISOString().slice(0, 10);
const blank = { title: '', description: '', category: 'Assignment', priority: 'Medium', status: 'Pending', startBy: '', dueDate: today };
const statuses = taskStatuses;
const categories = taskCategories;
const dateLabel = (date) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const prettyDay = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' }).format(new Date());

function useDialogAccessibility(ref, onClose) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const firstControl = ref.current?.querySelector('input:not([disabled]), button:not([disabled]), select:not([disabled]), textarea:not([disabled])');
    (firstControl || ref.current)?.focus();
    function onKeyDown(event) {
      if (event.key === 'Escape') { event.preventDefault(); closeRef.current(); }
      if (event.key !== 'Tab' || !ref.current) return;
      const items = [...ref.current.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])')];
      if (!items.length) return;
      const first = items[0], last = items.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      previousFocus?.focus?.();
    };
  }, [ref]);
}

function TaskModal({ task, onClose, onSave }) {
  const [form, setForm] = useState(task ? { ...task, startBy: task.startBy ? task.startBy.slice(0, 10) : '', dueDate: task.dueDate.slice(0, 10) } : blank);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const dialogRef = useRef(null);
  useDialogAccessibility(dialogRef, onClose);
  const change = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  async function submit(event) {
    event.preventDefault(); setFormError('');
    if (form.startBy && form.startBy > form.dueDate) { setFormError('Choose a start-by date on or before the due date.'); return; }
    setSaving(true);
    try { await onSave(form); onClose(); }
    catch (error) { setFormError(apiErrorMessage(error, 'Could not save this task.')); }
    finally { setSaving(false); }
  }
  return <div className="overlay" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <form ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="task-dialog-title" className="modal" onSubmit={submit}>
      <div className="modal-head"><div><div className="eyebrow">TASK DETAILS</div><h2 id="task-dialog-title">{task ? 'Edit task' : 'Create a task'}</h2></div><button type="button" className="icon-btn" aria-label="Close task form" onClick={onClose}><X size={19}/></button></div>
      <label>Task title<input autoFocus required minLength="2" maxLength="120" name="title" placeholder="e.g. Finish biology assignment" value={form.title} onChange={change}/></label>
      <label>Description <span className="optional">Optional</span><textarea name="description" maxLength="2000" rows="3" placeholder="Add a few details..." value={form.description} onChange={change}/></label>
      <div className="form-grid"><label>Category<select name="category" value={form.category} onChange={change}>{categories.map((value) => <option key={value}>{value}</option>)}</select></label><label>Priority<select name="priority" value={form.priority} onChange={change}>{['Low','Medium','High'].map((value) => <option key={value}>{value}</option>)}</select></label><label>Start by <span className="optional">Optional checkpoint</span><input type="date" name="startBy" max={form.dueDate} value={form.startBy || ''} onChange={change}/></label><label>Due date<input type="date" required name="dueDate" value={form.dueDate} onChange={change}/></label><label>Status<select name="status" value={form.status} onChange={change}>{statuses.map((value) => <option key={value}>{value}</option>)}</select></label></div>
      {formError && <div className="form-error" role="alert">{formError}</div>}
      <div className="modal-actions"><button type="button" className="btn secondary" onClick={onClose}>Cancel</button><button disabled={saving} className="btn primary">{saving ? 'Saving...' : task ? 'Save changes' : 'Create task'}</button></div>
    </form>
  </div>;
}

function ConfirmDelete({ task, onCancel, onConfirm, busy }) {
  const dialogRef = useRef(null);
  useDialogAccessibility(dialogRef, onCancel);
  return <div className="overlay" onMouseDown={(event) => event.target === event.currentTarget && onCancel()}><section ref={dialogRef} tabIndex={-1} role="alertdialog" aria-modal="true" aria-labelledby="delete-title" aria-describedby="delete-description" className="modal confirm-modal"><div className="modal-head"><div><div className="eyebrow">DELETE TASK</div><h2 id="delete-title">Delete this task?</h2></div><button type="button" className="icon-btn" aria-label="Close delete confirmation" onClick={onCancel}><X size={19}/></button></div><p id="delete-description">“{task.title}” will be removed from your task list. This cannot be undone.</p><div className="modal-actions"><button className="btn secondary" onClick={onCancel}>Keep task</button><button className="btn danger" disabled={busy} onClick={onConfirm}>{busy ? 'Deleting...' : 'Delete task'}</button></div></section></div>;
}

function activityText(activity) {
  if (activity.action === 'created') return 'created';
  if (activity.action === 'deleted') return 'deleted';
  if (activity.action === 'status_changed') return `changed status from ${activity.fromStatus} to ${activity.toStatus}`;
  return 'updated';
}

function App({ user, onLogout }) {
  const [tasks, setTasks] = useState([]), [activities, setActivities] = useState([]), [loading, setLoading] = useState(true), [activityLoading, setActivityLoading] = useState(true), [error, setError] = useState(''), [activityError, setActivityError] = useState(''), [notice, setNotice] = useState(''), [modal, setModal] = useState(null), [deleteTask, setDeleteTask] = useState(null), [deleting, setDeleting] = useState(false), [search, setSearch] = useState(''), [filters, setFilters] = useState({ status: 'All statuses', priority: 'All priorities', category: 'All categories', sort: 'Due date' }), [view, setView] = useState('dashboard'), [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation(), navigate = useNavigate();
  async function load() {
    setLoading(true); setError('');
    try { setTasks(await taskService.list()); }
    catch (reason) { setError(apiErrorMessage(reason, 'Could not connect to the TaskFlow API. Check that the backend and MongoDB are running.')); }
    finally { setLoading(false); }
  }
  async function loadActivities() {
    setActivityLoading(true); setActivityError('');
    try { setActivities(await activityService.list()); }
    catch (reason) { setActivityError(apiErrorMessage(reason, 'Could not load task activity.')); }
    finally { setActivityLoading(false); }
  }
  useEffect(() => { load(); loadActivities(); }, []);
  useEffect(() => { const timeout = setTimeout(() => setNotice(''), 3200); return () => clearTimeout(timeout); }, [notice]);
  useEffect(() => { setView(location.pathname === '/tasks' ? 'tasks' : 'dashboard'); }, [location.pathname]);
  const counts = useMemo(() => getTaskStats(tasks), [tasks]);
  const completion = counts.completion;
  const visible = useMemo(() => filterAndSortTasks(tasks, { ...filters, search }), [tasks, search, filters]);
  async function save(data) {
    if (modal?.task) await taskService.update(modal.task._id, data); else await taskService.create(data);
    await Promise.all([load(), loadActivities()]); setNotice(modal?.task ? 'Task updated' : 'Task created');
  }
  async function remove() {
    if (!deleteTask) return;
    setDeleting(true);
    try { await taskService.remove(deleteTask._id); setDeleteTask(null); await Promise.all([load(), loadActivities()]); setNotice('Task deleted'); }
    catch (reason) { setNotice(apiErrorMessage(reason, 'Could not delete task')); }
    finally { setDeleting(false); }
  }
  async function changeStatus(task, next) {
    if (task.status === next) return;
    try { const updated = await taskService.setStatus(task._id, next); setTasks((all) => all.map((item) => item._id === updated._id ? updated : item)); await loadActivities(); setNotice(`Status changed to ${next}`); }
    catch (reason) { setNotice(apiErrorMessage(reason, 'Could not update task')); }
  }
  function selectCategory(category) {
    setFilters((current) => ({ ...current, category })); setMobileOpen(false); navigate('/tasks');
  }
  const upcoming = useMemo(() => getUpcomingTasks(tasks), [tasks]);
  const taskRows = (rows) => rows.map((task) => <article className="task-row" key={task._id}>
    <button aria-label={task.status === 'Completed' ? 'Reopen task' : 'Mark complete'} className={`check ${task.status === 'Completed' ? 'checked' : ''}`} onClick={() => changeStatus(task, task.status === 'Completed' ? 'Pending' : 'Completed')}>{task.status === 'Completed' && <Check size={14}/>}</button>
    <div className="task-main"><button className={`task-name ${task.status === 'Completed' ? 'strike' : ''}`} onClick={() => setModal({ task })}>{task.title}</button><div className="task-meta"><span>{task.category}</span>{task.startBy && <><span className="dot">·</span><span>Start by {dateLabel(task.startBy)}</span></>}<span className="dot">·</span><span><CalendarDays size={12}/>Due {dateLabel(task.dueDate)}</span></div></div>
    <span className={`priority p-${task.priority.toLowerCase()}`}>{task.priority}</span>
    <label className="status-control"><span className="sr-only">Status for {task.title}</span><select className={`status-select s-${task.status.replace(' ','').toLowerCase()}`} aria-label={`Status for ${task.title}`} value={task.status} onChange={(event) => changeStatus(task, event.target.value)}>{statuses.map((value) => <option key={value}>{value}</option>)}</select></label>
    <div className="row-actions"><button className="icon-btn" aria-label={`Edit ${task.title}`} title="Edit task" onClick={() => setModal({ task })}><Settings size={16}/></button><button className="icon-btn delete" aria-label={`Delete ${task.title}`} title="Delete task" onClick={() => setDeleteTask(task)}><Trash2 size={16}/></button></div>
  </article>);

  return <div className="app-shell">
    <aside className={`sidebar ${mobileOpen ? 'mobile-open' : ''}`}><div className="brand"><span className="brand-mark"><Check size={19}/></span><span>taskflow<span className="brand-dot">.</span></span><button className="icon-btn mobile-close" aria-label="Close navigation" onClick={() => setMobileOpen(false)}><X/></button></div><div className="side-label">WORKSPACE</div><nav><NavLink to="/" end className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} onClick={() => setMobileOpen(false)}><LayoutDashboard size={18}/>Dashboard</NavLink><NavLink to="/tasks" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`} onClick={() => setMobileOpen(false)}><ClipboardList size={18}/>My tasks<span className="nav-count">{tasks.length}</span></NavLink></nav><div className="side-label category-label">YOUR CATEGORIES</div>
      {categories.slice(0, 3).map((category) => <button key={category} className={`category-link ${view === 'tasks' && filters.category === category ? 'selected' : ''}`} aria-pressed={view === 'tasks' && filters.category === category} onClick={() => selectCategory(category)}><span className={`category-icon ${category === 'Assignment' ? 'purple' : category === 'Project' ? 'orange' : 'green'}`}>{category === 'Assignment' ? <BookOpen size={15}/> : category === 'Project' ? <Sparkles size={15}/> : <CalendarDays size={15}/>}</span>{category === 'Assignment' ? 'Assignments' : `${category}s`}</button>)}
      <div className="sidebar-bottom"><div className="quote-card"><span className="quote-spark">✦</span><p>Small steps every day add up to big results.</p><span>KEEP GOING</span></div><div className="profile"><div className="avatar">{user?.name?.slice(0, 1).toUpperCase() || 'S'}</div><div className="profile-copy"><strong>{user?.name || 'Student'}</strong><small>{user?.email || 'My workspace'}</small></div><button className="icon-btn" onClick={onLogout} title="Sign out" aria-label="Sign out"><LogOut size={16}/></button></div></div></aside>
    <main className="main"><header className="topbar"><button className="icon-btn mobile-menu" aria-label="Open navigation" onClick={() => setMobileOpen(true)}><Menu/></button><div className="breadcrumb">Workspace <span>/</span> <strong>{view === 'dashboard' ? 'Dashboard' : 'My tasks'}</strong></div><div className="top-right"><span className="today-date">{prettyDay}</span><span className="avatar tiny">{user?.name?.slice(0, 1).toUpperCase() || 'S'}</span></div></header>
      <div className="content"><Routes><Route path="*" element={<><div className="page-heading"><div><div className="eyebrow">{prettyDay.toUpperCase()}</div><h1>{view === 'dashboard' ? `Good morning, ${user?.name?.split(' ')[0] || 'Student'}` : 'All tasks'} <span className="wave">✦</span></h1><p>{view === 'dashboard' ? 'Here’s your academic overview for today.' : 'Everything you need to get done, in one place.'}</p></div><button className="btn primary add-btn" onClick={() => setModal({})}><Plus size={17}/>Add new task</button></div>
        {error && <div className="error-banner" role="alert">{error}<button className="btn secondary" onClick={load}>Retry</button></div>}
        {view === 'dashboard' && <><section className="stats-grid"><div className="stat-card"><div className="stat-top"><span>Total tasks</span><span className="stat-icon violet"><ListTodo size={18}/></span></div><strong>{counts.total}</strong><small>Across all categories</small></div><div className="stat-card"><div className="stat-top"><span>Completed</span><span className="stat-icon mint"><Check size={18}/></span></div><strong>{counts.completed}</strong><small>Great work, keep it up!</small></div><div className="stat-card"><div className="stat-top"><span>In progress</span><span className="stat-icon amber"><Clock3 size={18}/></span></div><strong>{counts.progress}</strong><small>Tasks you’re working on</small></div><div className="stat-card"><div className="stat-top"><span>Pending</span><span className="stat-icon rose"><CalendarDays size={18}/></span></div><strong>{counts.pending}</strong><small>Waiting to get started</small></div><div className="stat-card completion-card"><div className="stat-top"><span>Completion</span><span className="stat-icon mint"><Check size={18}/></span></div><strong>{completion}%</strong><small>{counts.completed} of {counts.total} tasks complete</small><progress value={completion} max="100" aria-label="Task completion percentage"/></div></section>
          <section className="dashboard-grid"><div className="panel recent-panel"><div className="panel-head"><div><h2>Recent tasks</h2><p>Your latest assignments and activities</p></div><NavLink to="/tasks" className="text-link">View all <span>→</span></NavLink></div>{loading ? <div className="loading"><span className="spinner"/>Loading tasks...</div> : tasks.length ? taskRows([...tasks].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5)) : <div className="empty"><span className="empty-symbol"><ListTodo/></span><strong>Ready when you are</strong><span>Start by adding your first task.</span><button className="btn primary" onClick={() => setModal({})}>Create a task</button></div>}</div>
            <div className="panel upcoming-panel"><div className="panel-head"><div><h2>Upcoming checkpoints</h2><p>Start early and keep due dates visible</p></div><span className="calendar-badge"><CalendarDays size={17}/></span></div>{upcoming.length ? upcoming.map((task) => <div className="upcoming-item" key={task._id}><div className="date-tile"><strong>{new Date(task.nextDate).getDate()}</strong><span>{new Date(task.nextDate).toLocaleDateString('en-US', { month: 'short' }).toUpperCase()}</span></div><div className="upcoming-info"><strong>{task.title}</strong><span>{task.nextLabel} · {task.category} · {task.priority} priority</span></div></div>) : <div className="empty mini"><span>No upcoming deadlines.</span></div>}<div className="week-note"><span>✦</span> You’re making progress. Keep it up!</div></div>
          </section>
          <section className="panel activity-panel"><div className="panel-head"><div><h2>Recent activity</h2><p>Changes you made to your tasks</p></div><Clock3 size={17}/></div>{activityLoading ? <div className="loading"><span className="spinner"/>Loading activity...</div> : activityError ? <div className="empty mini" role="alert"><span>{activityError}</span><button className="btn secondary" onClick={loadActivities}>Retry</button></div> : activities.length ? <ul className="activity-list">{activities.map((activity) => <li key={activity._id}><span className={`activity-dot action-${activity.action}`}/><div><strong>{activity.taskTitle}</strong> {activityText(activity)}<time dateTime={activity.createdAt}>{new Date(activity.createdAt).toLocaleString()}</time></div></li>)}</ul> : <div className="empty mini"><span>No task activity yet. It will appear here as you work.</span></div>}</section></>}
        {view === 'tasks' && <section className="panel task-list-panel"><div className="filters"><div className="search-box"><Search size={17}/><input aria-label="Search tasks" placeholder="Search titles and descriptions..." value={search} onChange={(event) => setSearch(event.target.value)}/>{search && <button className="icon-btn" aria-label="Clear search" onClick={() => setSearch('')}><X size={14}/></button>}</div><select aria-label="Filter by status" value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })}>{['All statuses', ...statuses].map((value) => <option key={value}>{value}</option>)}</select><select aria-label="Filter by priority" value={filters.priority} onChange={(event) => setFilters({ ...filters, priority: event.target.value })}>{['All priorities', 'Low', 'Medium', 'High'].map((value) => <option key={value}>{value}</option>)}</select><select aria-label="Filter by category" value={filters.category} onChange={(event) => setFilters({ ...filters, category: event.target.value })}>{['All categories', ...categories].map((value) => <option key={value}>{value}</option>)}</select><select aria-label="Sort tasks" value={filters.sort} onChange={(event) => setFilters({ ...filters, sort: event.target.value })}><option>Due date</option><option>Newest</option></select></div>{loading ? <div className="loading"><span className="spinner"/>Loading tasks...</div> : visible.length ? taskRows(visible) : <div className="empty"><span className="empty-symbol"><Search/></span><strong>{tasks.length ? 'No matching tasks' : 'No tasks yet'}</strong><span>{tasks.length ? 'Try changing your search or filters.' : 'Add a task to start organizing your work.'}</span>{!tasks.length && <button className="btn primary" onClick={() => setModal({})}>Add your first task</button>}</div>}</section>}
      </>}/></Routes></div><footer className="footer"><span>© 2025 TaskFlow</span><span><CircleHelp size={14}/> Your calm space to get things done</span></footer></main>
    {modal && <TaskModal task={modal.task} onClose={() => setModal(null)} onSave={save}/>} {deleteTask && <ConfirmDelete task={deleteTask} onCancel={() => setDeleteTask(null)} onConfirm={remove} busy={deleting}/>} {notice && <div className="toast" role="status" aria-live="polite"><span className="toast-check"><Check size={14}/></span>{notice}<button className="icon-btn" aria-label="Dismiss notification" onClick={() => setNotice('')}><X size={15}/></button></div>}
  </div>;
}

export default App;

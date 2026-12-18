import mongoose from 'mongoose';
import Task from '../models/Task.js';
import Activity from '../models/Activity.js';
import { sendApiError } from '../utils/apiResponse.js';

const fields = ['title', 'description', 'category', 'priority', 'status', 'startBy', 'dueDate'];
function clean(body) {
  return Object.fromEntries(fields.filter((key) => body[key] !== undefined).map((key) => [key, key === 'startBy' && body[key] === '' ? null : body[key]]));
}
function hasValidDateOrder(startBy, dueDate) {
  if (startBy && Number.isNaN(new Date(startBy).getTime())) return false;
  if (dueDate && Number.isNaN(new Date(dueDate).getTime())) return false;
  if (!startBy || !dueDate) return true;
  return new Date(startBy) <= new Date(dueDate);
}
function validId(id) { return mongoose.isValidObjectId(id); }
function validBody(body) { return body && typeof body === 'object' && !Array.isArray(body); }
function hasUnsupportedFields(body) { return Object.keys(body).some((key) => !fields.includes(key)); }
async function recordActivity(activity) {
  try {
    await Activity.create(activity);
  } catch (error) {
    // A task write must not be reported as failed after MongoDB already saved it.
    console.error('Could not record task activity:', error);
  }
}

export async function listTasks(req, res, next) {
  try {
    const tasks = await Task.find({ owner: req.user.id }).sort({ dueDate: 1, createdAt: -1 });
    res.json(tasks);
  } catch (error) { next(error); }
}
export async function getTask(req, res, next) {
  try {
    if (!validId(req.params.id)) return sendApiError(res, 400, 'INVALID_ID', 'Task id is invalid.');
    const task = await Task.findOne({ _id: req.params.id, owner: req.user.id });
    if (!task) return sendApiError(res, 404, 'TASK_NOT_FOUND', 'Task not found.');
    res.json(task);
  } catch (error) { next(error); }
}
export async function createTask(req, res, next) {
  try {
    if (!validBody(req.body)) return sendApiError(res, 400, 'INVALID_BODY', 'Request body must be a JSON object.');
    if (hasUnsupportedFields(req.body)) return sendApiError(res, 400, 'UNKNOWN_FIELD', 'Request contains unsupported task fields.');
    const data = clean(req.body);
    if (!hasValidDateOrder(data.startBy, data.dueDate)) return sendApiError(res, 400, 'INVALID_DATE', 'Dates must be valid, and the start-by date must be on or before the due date.');
    const task = await Task.create({ ...data, owner: req.user.id });
    await recordActivity({ owner: req.user.id, taskId: task._id, taskTitle: task.title, action: 'created', toStatus: task.status });
    res.status(201).json(task);
  }
  catch (error) { next(error); }
}
export async function updateTask(req, res, next) {
  try {
    if (!validId(req.params.id)) return sendApiError(res, 400, 'INVALID_ID', 'Task id is invalid.');
    const current = await Task.findOne({ _id: req.params.id, owner: req.user.id });
    if (!current) return sendApiError(res, 404, 'TASK_NOT_FOUND', 'Task not found.');
    if (!validBody(req.body)) return sendApiError(res, 400, 'INVALID_BODY', 'Request body must be a JSON object.');
    if (hasUnsupportedFields(req.body)) return sendApiError(res, 400, 'UNKNOWN_FIELD', 'Request contains unsupported task fields.');
    const data = clean(req.body);
    const startBy = data.startBy === undefined ? current.startBy : data.startBy;
    const dueDate = data.dueDate === undefined ? current.dueDate : data.dueDate;
    if (!hasValidDateOrder(startBy, dueDate)) return sendApiError(res, 400, 'INVALID_DATE', 'Dates must be valid, and the start-by date must be on or before the due date.');
    const previousStatus = current.status;
    const task = await Task.findOneAndUpdate({ _id: req.params.id, owner: req.user.id }, data, { new: true, runValidators: true });
    await recordActivity({ owner: req.user.id, taskId: task._id, taskTitle: task.title, action: previousStatus !== task.status ? 'status_changed' : 'updated', ...(previousStatus !== task.status ? { fromStatus: previousStatus, toStatus: task.status } : {}) });
    res.json(task);
  } catch (error) { next(error); }
}
export async function deleteTask(req, res, next) {
  try {
    if (!validId(req.params.id)) return sendApiError(res, 400, 'INVALID_ID', 'Task id is invalid.');
    const task = await Task.findOneAndDelete({ _id: req.params.id, owner: req.user.id });
    if (!task) return sendApiError(res, 404, 'TASK_NOT_FOUND', 'Task not found.');
    await recordActivity({ owner: req.user.id, taskId: task._id, taskTitle: task.title, action: 'deleted', fromStatus: task.status });
    res.status(204).end();
  } catch (error) { next(error); }
}
export async function updateStatus(req, res, next) {
  try {
    if (!validId(req.params.id)) return sendApiError(res, 400, 'INVALID_ID', 'Task id is invalid.');
    if (!validBody(req.body) || !['Pending', 'In Progress', 'Completed'].includes(req.body.status)) return sendApiError(res, 400, 'INVALID_STATUS', 'Status must be Pending, In Progress, or Completed.');
    const current = await Task.findOne({ _id: req.params.id, owner: req.user.id });
    if (!current) return sendApiError(res, 404, 'TASK_NOT_FOUND', 'Task not found.');
    const previousStatus = current.status;
    const task = await Task.findOneAndUpdate({ _id: req.params.id, owner: req.user.id }, { status: req.body.status }, { new: true, runValidators: true });
    if (!task) return sendApiError(res, 404, 'TASK_NOT_FOUND', 'Task not found.');
    if (previousStatus !== task.status) await recordActivity({ owner: req.user.id, taskId: task._id, taskTitle: task.title, action: 'status_changed', fromStatus: previousStatus, toStatus: task.status });
    res.json(task);
  } catch (error) { next(error); }
}

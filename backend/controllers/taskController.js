import mongoose from 'mongoose';
import Task from '../models/Task.js';

const fields = ['title', 'description', 'category', 'priority', 'status', 'startBy', 'dueDate'];
function clean(body) {
  return Object.fromEntries(fields.filter((key) => body[key] !== undefined).map((key) => [key, key === 'startBy' && body[key] === '' ? null : body[key]]));
}
function hasValidDateOrder(startBy, dueDate) {
  if (!startBy || !dueDate) return true;
  const start = new Date(startBy);
  const due = new Date(dueDate);
  return Number.isNaN(start.getTime()) || Number.isNaN(due.getTime()) || start <= due;
}
function validId(id) { return mongoose.isValidObjectId(id); }

export async function listTasks(req, res, next) {
  try {
    const tasks = await Task.find({ owner: req.user.id }).sort({ dueDate: 1, createdAt: -1 });
    res.json(tasks);
  } catch (error) { next(error); }
}
export async function getTask(req, res, next) {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid task id.' });
    const task = await Task.findOne({ _id: req.params.id, owner: req.user.id });
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    res.json(task);
  } catch (error) { next(error); }
}
export async function createTask(req, res, next) {
  try {
    const data = clean(req.body);
    if (!hasValidDateOrder(data.startBy, data.dueDate)) return res.status(400).json({ message: 'Start-by date must be on or before the due date.' });
    const task = await Task.create({ ...data, owner: req.user.id });
    res.status(201).json(task);
  }
  catch (error) { next(error); }
}
export async function updateTask(req, res, next) {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid task id.' });
    const current = await Task.findOne({ _id: req.params.id, owner: req.user.id });
    if (!current) return res.status(404).json({ message: 'Task not found.' });
    const data = clean(req.body);
    const startBy = data.startBy === undefined ? current.startBy : data.startBy;
    const dueDate = data.dueDate === undefined ? current.dueDate : data.dueDate;
    if (!hasValidDateOrder(startBy, dueDate)) return res.status(400).json({ message: 'Start-by date must be on or before the due date.' });
    const task = await Task.findOneAndUpdate({ _id: req.params.id, owner: req.user.id }, data, { new: true, runValidators: true });
    res.json(task);
  } catch (error) { next(error); }
}
export async function deleteTask(req, res, next) {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid task id.' });
    const task = await Task.findOneAndDelete({ _id: req.params.id, owner: req.user.id });
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    res.status(204).end();
  } catch (error) { next(error); }
}
export async function updateStatus(req, res, next) {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid task id.' });
    if (!['Pending', 'In Progress', 'Completed'].includes(req.body.status)) return res.status(400).json({ message: 'Status must be Pending, In Progress, or Completed.' });
    const task = await Task.findOneAndUpdate({ _id: req.params.id, owner: req.user.id }, { status: req.body.status }, { new: true, runValidators: true });
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    res.json(task);
  } catch (error) { next(error); }
}

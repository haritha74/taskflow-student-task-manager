import mongoose from 'mongoose';
import Task from '../models/Task.js';

const fields = ['title', 'description', 'category', 'priority', 'status', 'dueDate'];
function clean(body) { return Object.fromEntries(fields.filter((key) => body[key] !== undefined).map((key) => [key, body[key]])); }
function validId(id) { return mongoose.isValidObjectId(id); }

export async function listTasks(req, res, next) {
  try {
    const tasks = await Task.find().sort({ dueDate: 1, createdAt: -1 });
    res.json(tasks);
  } catch (error) { next(error); }
}
export async function getTask(req, res, next) {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid task id.' });
    const task = await Task.findById(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    res.json(task);
  } catch (error) { next(error); }
}
export async function createTask(req, res, next) {
  try { const task = await Task.create(clean(req.body)); res.status(201).json(task); }
  catch (error) { next(error); }
}
export async function updateTask(req, res, next) {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid task id.' });
    const task = await Task.findByIdAndUpdate(req.params.id, clean(req.body), { new: true, runValidators: true });
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    res.json(task);
  } catch (error) { next(error); }
}
export async function deleteTask(req, res, next) {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid task id.' });
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    res.status(204).end();
  } catch (error) { next(error); }
}
export async function updateStatus(req, res, next) {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ message: 'Invalid task id.' });
    if (!['Pending', 'In Progress', 'Completed'].includes(req.body.status)) return res.status(400).json({ message: 'Status must be Pending, In Progress, or Completed.' });
    const task = await Task.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true, runValidators: true });
    if (!task) return res.status(404).json({ message: 'Task not found.' });
    res.json(task);
  } catch (error) { next(error); }
}

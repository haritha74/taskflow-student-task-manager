import { Router } from 'express';
import { createTask, deleteTask, getTask, listTasks, updateStatus, updateTask } from '../controllers/taskController.js';
const router = Router();
router.route('/').get(listTasks).post(createTask);
router.route('/:id').get(getTask).put(updateTask).delete(deleteTask);
router.patch('/:id/status', updateStatus);
export default router;

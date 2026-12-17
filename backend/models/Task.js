import mongoose from 'mongoose';

const taskSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: [true, 'Title is required'], trim: true, minlength: 2, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 2000, default: '' },
  category: { type: String, enum: ['Assignment', 'Exam', 'Project', 'Personal'], default: 'Assignment' },
  priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
  status: { type: String, enum: ['Pending', 'In Progress', 'Completed'], default: 'Pending' },
  startBy: { type: Date, default: null },
  dueDate: { type: Date, required: [true, 'Due date is required'] }
}, { timestamps: true, versionKey: false });

export default mongoose.model('Task', taskSchema);

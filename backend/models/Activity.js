import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  taskId: { type: mongoose.Schema.Types.ObjectId, required: true },
  taskTitle: { type: String, required: true, trim: true, maxlength: 120 },
  action: { type: String, enum: ['created', 'updated', 'status_changed', 'deleted'], required: true },
  fromStatus: { type: String, enum: ['Pending', 'In Progress', 'Completed'] },
  toStatus: { type: String, enum: ['Pending', 'In Progress', 'Completed'] }
}, { timestamps: true, versionKey: false });

activitySchema.index({ owner: 1, createdAt: -1 });

export default mongoose.model('Activity', activitySchema);

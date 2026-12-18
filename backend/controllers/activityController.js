import Activity from '../models/Activity.js';

export async function listActivities(req, res, next) {
  try {
    const activities = await Activity.find({ owner: req.user.id })
      .sort({ createdAt: -1, _id: -1 })
      .limit(8)
      .lean();
    res.json(activities);
  } catch (error) {
    next(error);
  }
}

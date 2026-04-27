import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  type: {
    type: String,
    enum: ['deadline', 'reminder', 'alert', 'system', 'workflow'],
    required: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
  },
  message: {
    type: String,
    required: true,
  },
  isRead: { type: Boolean, default: false },
  scheduledFor: Date,
  sentAt: Date,
  metadata: {
    electionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Election' },
    workflowId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workflow' },
    actionUrl: String,
  },
}, {
  timestamps: true,
});

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ scheduledFor: 1, sentAt: 1 });

const Notification = mongoose.model('Notification', notificationSchema);
export default Notification;

import mongoose from 'mongoose';

const userProgressSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  workflowId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Workflow',
    required: true,
  },
  currentStepId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'WorkflowStep',
  },
  status: {
    type: String,
    enum: ['not_started', 'in_progress', 'completed', 'paused'],
    default: 'not_started',
  },
  completedSteps: [{
    stepId: { type: mongoose.Schema.Types.ObjectId, ref: 'WorkflowStep' },
    completedAt: { type: Date, default: Date.now },
    data: mongoose.Schema.Types.Mixed, // any form data submitted for this step
  }],
  startedAt: Date,
  completedAt: Date,
  lastActivityAt: { type: Date, default: Date.now },
}, {
  timestamps: true,
});

// One progress per user per workflow
userProgressSchema.index({ userId: 1, workflowId: 1 }, { unique: true });

const UserProgress = mongoose.model('UserProgress', userProgressSchema);
export default UserProgress;

import mongoose from 'mongoose';

const workflowSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Workflow name is required'],
    trim: true,
  },
  description: { type: String, trim: true },
  type: {
    type: String,
    enum: [
      'voter_registration',
      'candidate_nomination',
      'voter_id_correction',
      'booth_change',
      'grievance',
      'custom',
    ],
    required: true,
  },
  targetRole: {
    type: String,
    enum: ['voter', 'candidate', 'all'],
    default: 'all',
  },
  electionId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Election',
  },
  isActive: { type: Boolean, default: true },
  estimatedMinutes: Number,
  icon: { type: String, default: '📋' },
}, {
  timestamps: true,
});

workflowSchema.index({ isActive: 1, type: 1 });

const Workflow = mongoose.model('Workflow', workflowSchema);
export default Workflow;

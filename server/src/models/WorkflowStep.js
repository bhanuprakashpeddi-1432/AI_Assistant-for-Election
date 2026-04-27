import mongoose from 'mongoose';

const workflowStepSchema = new mongoose.Schema({
  workflowId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Workflow',
    required: true,
    index: true,
  },
  order: {
    type: Number,
    required: true,
  },
  title: {
    type: String,
    required: [true, 'Step title is required'],
    trim: true,
  },
  description: { type: String, trim: true },
  instructions: { type: String }, // rich markdown instructions
  requiresDocument: { type: Boolean, default: false },
  documentType: {
    type: String,
    enum: ['voter_id', 'aadhaar', 'pan', 'passport', 'photo', 'address_proof', 'other', null],
    default: null,
  },
  validations: {
    minAge: Number,
    requiresOTP: { type: Boolean, default: false },
    requiredFields: [String],
  },
  helpText: { type: String }, // contextual help for the chatbot
  estimatedMinutes: { type: Number, default: 5 },
}, {
  timestamps: true,
});

// Ensure unique ordering within a workflow
workflowStepSchema.index({ workflowId: 1, order: 1 }, { unique: true });

const WorkflowStep = mongoose.model('WorkflowStep', workflowStepSchema);
export default WorkflowStep;

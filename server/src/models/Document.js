import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  workflowStepId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'WorkflowStep',
  },
  type: {
    type: String,
    enum: ['voter_id', 'aadhaar', 'pan', 'passport', 'photo', 'address_proof', 'other'],
    required: true,
  },
  originalName: { type: String, required: true },
  filePath: { type: String, required: true },
  mimeType: { type: String },
  fileSize: { type: Number }, // bytes
  status: {
    type: String,
    enum: ['pending', 'verified', 'rejected'],
    default: 'pending',
  },
  rejectionReason: String,
  verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  verifiedAt: Date,
}, {
  timestamps: true,
});

documentSchema.index({ userId: 1, type: 1 });
documentSchema.index({ status: 1 });

const Document = mongoose.model('Document', documentSchema);
export default Document;

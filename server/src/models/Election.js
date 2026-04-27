import mongoose from 'mongoose';

const electionSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Election name is required'],
    trim: true,
  },
  type: {
    type: String,
    enum: ['general', 'state', 'local', 'bypolls'],
    required: true,
  },
  state: { type: String, trim: true },
  constituency: { type: String, trim: true },
  registrationDeadline: { type: Date, required: true },
  earlyVotingStart: Date,
  electionDay: { type: Date, required: true },
  resultsDate: Date,
  status: {
    type: String,
    enum: ['upcoming', 'active', 'completed', 'cancelled'],
    default: 'upcoming',
  },
  metadata: {
    totalConstituencies: Number,
    totalVoters: Number,
    description: String,
  },
  isActive: { type: Boolean, default: true },
}, {
  timestamps: true,
});

// Index for efficient queries
electionSchema.index({ status: 1, electionDay: 1 });
electionSchema.index({ state: 1, status: 1 });

const Election = mongoose.model('Election', electionSchema);
export default Election;

import mongoose from 'mongoose';

const chatSessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    index: true,
  },
  sessionId: {
    type: String,
    required: true,
    index: true,
  },
  messages: [{
    role: { type: String, enum: ['user', 'bot', 'system'], required: true },
    text: { type: String, required: true },
    intent: String,
    language: String,
    timestamp: { type: Date, default: Date.now },
  }],
  context: {
    detectedLanguage: String,
    currentWorkflowId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workflow' },
    lastIntent: String,
    userLocation: {
      state: String,
      constituency: String,
    },
  },
  isActive: { type: Boolean, default: true },
}, {
  timestamps: true,
});

chatSessionSchema.index({ sessionId: 1, isActive: 1 });
chatSessionSchema.index({ userId: 1, createdAt: -1 });

const ChatSession = mongoose.model('ChatSession', chatSessionSchema);
export default ChatSession;

const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  chat: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Chat',
    required: true
  },
  messageId: {
    type: String,
    required: true
  },
  feedbackType: {
    type: String,
    enum: ['up', 'down'],
    required: true
  },
  rating: {
    type: Number,
    min: 1,
    max: 5,
    default: null
  },
  categories: [{
    type: String,
    enum: ['helpful', 'accurate', 'detailed', 'confusing', 'incorrect', 'too_brief', 'irrelevant']
  }],
  comment: {
    type: String,
    maxlength: 500,
    default: null
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for faster queries
feedbackSchema.index({ user: 1, chat: 1, messageId: 1 });

module.exports = mongoose.model('Feedback', feedbackSchema);


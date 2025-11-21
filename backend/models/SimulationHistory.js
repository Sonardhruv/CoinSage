const mongoose = require('mongoose');

const simulationHistorySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  scenarioName: {
    type: String,
    required: true,
    trim: true
  },
  scenarioDetails: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  result: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for efficient queries
simulationHistorySchema.index({ user: 1, timestamp: -1 });

module.exports = mongoose.model('SimulationHistory', simulationHistorySchema);

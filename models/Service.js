const mongoose = require('mongoose');

const serviceSchema = new mongoose.Schema(
  {
    installationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Installation',
      required: [true, 'Installation reference is required'],
    },
    serviceDate: { type: Date, required: [true, 'Service date is required'] },
    notes: { type: String, trim: true },
    images: [{ type: String }],
    completedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Completed by user is required'],
    },
    status: {
      type: String,
      enum: ['scheduled', 'completed', 'cancelled'],
      default: 'completed',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Service', serviceSchema);

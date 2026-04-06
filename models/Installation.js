const mongoose = require('mongoose');

const installationSchema = new mongoose.Schema(
  {
    customerName: { type: String, required: [true, 'Customer name is required'], trim: true },
    phone: { type: String, required: [true, 'Phone number is required'], trim: true },
    address: { type: String, required: [true, 'Address is required'], trim: true },
    location: {
      lat: { type: Number, required: [true, 'Latitude is required'] },
      lng: { type: Number, required: [true, 'Longitude is required'] },
    },
    systemCapacity: { type: String, required: [true, 'System capacity is required'] },
    panelType: { type: String, required: [true, 'Panel type is required'] },
    inverterModel: { type: String, required: [true, 'Inverter model is required'] },
    installationDate: { type: Date, required: [true, 'Installation date is required'] },
    nextServiceDate: { type: Date },
    supervisorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Supervisor is required'],
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'pending'],
      default: 'active',
    },
    notes: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Installation', installationSchema);

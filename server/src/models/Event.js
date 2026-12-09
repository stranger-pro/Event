const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    organization: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Event name is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    category: {
      type: String,
      trim: true,
      default: 'General',
    },
    date: {
      type: Date,
    },
    startTime: {
      type: String,
      trim: true,
      default: '',
    },
    endTime: {
      type: String,
      trim: true,
      default: '',
    },
    mode: {
      type: String,
      enum: ['online', 'offline'],
      default: 'offline',
    },
    venue: {
      type: String,
      trim: true,
      default: '',
    },
    organizer: {
      name: { type: String, trim: true, default: '' },
      email: { type: String, trim: true, lowercase: true, default: '' },
      phone: { type: String, trim: true, default: '' },
    },
    contact: {
      email: { type: String, trim: true, lowercase: true, default: '' },
      phone: { type: String, trim: true, default: '' },
    },
    bannerUrl: {
      type: String,
      default: '',
    },
    bannerPublicId: {
      type: String,
      default: '',
    },
    logoUrl: {
      type: String,
      default: '',
    },
    logoPublicId: {
      type: String,
      default: '',
    },
    gallery: {
      type: [String],
      default: [],
    },
    videoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['draft', 'published', 'unpublished', 'closed', 'cancelled'],
      default: 'draft',
    },
    registrationStart: {
      type: Date,
    },
    registrationEnd: {
      type: Date,
    },
    maxRegistrations: {
      type: Number,
      min: 1,
      default: null,
    },
    registrationCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    isTakenDown: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Check if registration is currently open based on status, dates, and capacity
eventSchema.methods.isRegistrationOpen = function (now = new Date()) {
  if (this.status !== 'published' || this.isTakenDown) return false;
  if (this.registrationStart && now < this.registrationStart) return false;
  if (this.registrationEnd && now > this.registrationEnd) return false;
  if (this.maxRegistrations && this.registrationCount >= this.maxRegistrations) {
    return false;
  }
  return true;
};

module.exports = mongoose.model('Event', eventSchema);

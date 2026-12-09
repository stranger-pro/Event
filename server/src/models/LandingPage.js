const mongoose = require('mongoose');

const sectionSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['about', 'schedule', 'speakers', 'sponsors', 'venue', 'faqs', 'contact'],
      required: true,
    },
    title: {
      type: String,
      trim: true,
      default: '',
    },
    enabled: {
      type: Boolean,
      default: true,
    },
    order: {
      type: Number,
      default: 0,
    },
    content: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  { _id: false }
);

const landingPageSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
      unique: true,
    },
    template: {
      type: String,
      enum: ['classic', 'modern', 'minimal'],
      default: 'classic',
    },
    theme: {
      primaryColor: { type: String, default: '#2563eb' },
      secondaryColor: { type: String, default: '#1e40af' },
      backgroundColor: { type: String, default: '#ffffff' },
      textColor: { type: String, default: '#111827' },
      fontFamily: { type: String, default: 'Inter' },
      buttonStyle: {
        type: String,
        enum: ['rounded', 'pill', 'square'],
        default: 'rounded',
      },
    },
    heroHeading: {
      type: String,
      trim: true,
      default: '',
    },
    heroSubheading: {
      type: String,
      trim: true,
      default: '',
    },
    highlights: {
      type: [String],
      default: [],
    },
    sections: {
      type: [sectionSchema],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('LandingPage', landingPageSchema);

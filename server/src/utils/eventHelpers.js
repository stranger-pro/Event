const mongoose = require('mongoose');
const Event = require('../models/Event');
const ApiError = require('../utils/ApiError');

// Load an event only if it belongs to the logged-in organization
async function getOwnedEvent(req, paramName = 'id') {
  const eventId = req.params[paramName];

  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    throw new ApiError(404, 'Event not found');
  }

  const event = await Event.findOne({
    _id: eventId,
    organization: req.user._id,
  });

  if (!event) {
    throw new ApiError(404, 'Event not found');
  }

  return event;
}

// Default landing page content created automatically when a new event is created
function buildDefaultLandingPage(event) {
  return {
    event: event._id,
    template: 'classic',
    theme: {
      primaryColor: '#2563eb',
      secondaryColor: '#1e40af',
      backgroundColor: '#ffffff',
      textColor: '#111827',
      fontFamily: 'Inter',
      buttonStyle: 'rounded',
    },
    heroHeading: event.name,
    heroSubheading: event.description || 'Join us for this upcoming event.',
    highlights: [],
    sections: [
      {
        id: 'sec-about',
        type: 'about',
        title: 'About the Event',
        enabled: true,
        order: 0,
        content: {
          text: event.description || '',
          images: [],
        },
      },
      {
        id: 'sec-schedule',
        type: 'schedule',
        title: 'Schedule',
        enabled: true,
        order: 1,
        content: [],
      },
      {
        id: 'sec-speakers',
        type: 'speakers',
        title: 'Speakers',
        enabled: false,
        order: 2,
        content: [],
      },
      {
        id: 'sec-sponsors',
        type: 'sponsors',
        title: 'Sponsors',
        enabled: false,
        order: 3,
        content: [],
      },
      {
        id: 'sec-venue',
        type: 'venue',
        title: 'Venue & Location',
        enabled: true,
        order: 4,
        content: {
          address: event.venue || '',
          mapLink: '',
          notes: '',
        },
      },
      {
        id: 'sec-faqs',
        type: 'faqs',
        title: 'FAQs',
        enabled: false,
        order: 5,
        content: [],
      },
      {
        id: 'sec-contact',
        type: 'contact',
        title: 'Contact Us',
        enabled: true,
        order: 6,
        content: {
          email: event.contact?.email || event.organizer?.email || '',
          phone: event.contact?.phone || event.organizer?.phone || '',
          website: '',
          socials: '',
        },
      },
    ],
  };
}

// Default mandatory fields created automatically for a new event's form
function buildDefaultFormFields() {
  return [
    {
      key: 'full_name',
      label: 'Full Name',
      type: 'text',
      required: true,
      placeholder: 'Enter your full name',
      options: [],
      order: 0,
      isDefault: true,
    },
    {
      key: 'email',
      label: 'Email Address',
      type: 'email',
      required: true,
      placeholder: 'Enter your email address',
      options: [],
      order: 1,
      isDefault: true,
    },
    {
      key: 'phone',
      label: 'Phone Number',
      type: 'phone',
      required: true,
      placeholder: 'Enter your phone number',
      options: [],
      order: 2,
      isDefault: true,
    },
  ];
}

// Escape user search strings before using in MongoDB $regex
function escapeRegex(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
  getOwnedEvent,
  buildDefaultLandingPage,
  buildDefaultFormFields,
  escapeRegex,
};

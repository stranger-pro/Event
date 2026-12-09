import api from './axios';

// Events CRUD & status
export async function fetchMyEvents(params = {}) {
  const { data } = await api.get('/events', { params });
  return data;
}

export async function fetchEventById(eventId) {
  const { data } = await api.get(`/events/${eventId}`);
  return data;
}

export async function createEvent(payload) {
  const { data } = await api.post('/events', payload);
  return data;
}

export async function updateEvent(eventId, payload) {
  const { data } = await api.put(`/events/${eventId}`, payload);
  return data;
}

export async function deleteEventById(eventId) {
  const { data } = await api.delete(`/events/${eventId}`);
  return data;
}

export async function publishEventById(eventId) {
  const { data } = await api.patch(`/events/${eventId}/publish`);
  return data;
}

export async function unpublishEventById(eventId) {
  const { data } = await api.patch(`/events/${eventId}/unpublish`);
  return data;
}

export async function closeRegistrationsById(eventId) {
  const { data } = await api.patch(`/events/${eventId}/close-registrations`);
  return data;
}

export async function cancelEventById(eventId) {
  const { data } = await api.patch(`/events/${eventId}/cancel`);
  return data;
}

// Landing page builder
export async function fetchLandingPage(eventId) {
  const { data } = await api.get(`/events/${eventId}/landing-page`);
  return data;
}

export async function saveLandingPage(eventId, payload) {
  const { data } = await api.put(`/events/${eventId}/landing-page`, payload);
  return data;
}

export async function uploadLandingImage(eventId, file) {
  const formData = new FormData();
  formData.append('image', file);
  const { data } = await api.post(`/events/${eventId}/landing-page/upload`, formData);
  return data;
}

// Form builder
export async function fetchEventForm(eventId) {
  const { data } = await api.get(`/events/${eventId}/form`);
  return data;
}

export async function saveEventForm(eventId, fields) {
  const { data } = await api.put(`/events/${eventId}/form`, { fields });
  return data;
}

// Ticket categories & registration settings
export async function fetchEventTickets(eventId) {
  const { data } = await api.get(`/events/${eventId}/tickets`);
  return data;
}

export async function createEventTicket(eventId, payload) {
  const { data } = await api.post(`/events/${eventId}/tickets`, payload);
  return data;
}

export async function updateEventTicket(eventId, ticketId, payload) {
  const { data } = await api.put(`/events/${eventId}/tickets/${ticketId}`, payload);
  return data;
}

export async function deleteEventTicket(eventId, ticketId) {
  const { data } = await api.delete(`/events/${eventId}/tickets/${ticketId}`);
  return data;
}

export async function saveRegistrationSettings(eventId, payload) {
  const { data } = await api.put(`/events/${eventId}/registration-settings`, payload);
  return data;
}

// Event management stats & participants
export async function fetchEventStats(eventId) {
  const { data } = await api.get(`/events/${eventId}/stats`);
  return data;
}

export async function fetchEventParticipants(eventId, params = {}) {
  const { data } = await api.get(`/events/${eventId}/participants`, { params });
  return data;
}

export async function fetchParticipantDetails(eventId, regId) {
  const { data } = await api.get(`/events/${eventId}/participants/${regId}`);
  return data;
}

export async function exportParticipantsCsvFile(eventId, params = {}) {
  const response = await api.get(`/events/${eventId}/participants/export`, {
    params,
    responseType: 'blob',
  });
  return response.data;
}

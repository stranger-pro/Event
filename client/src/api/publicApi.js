import api from './axios';

export async function fetchPublicEvents(params = {}) {
  const { data } = await api.get('/public/events', { params });
  return data;
}

export async function fetchPublicEvent(slug) {
  const { data } = await api.get(`/public/events/${slug}`);
  return data;
}

export async function submitPublicRegistration(slug, payload) {
  const { data } = await api.post(`/public/events/${slug}/register`, payload);
  return data;
}

export async function fetchPublicRegistration(registrationId) {
  const { data } = await api.get(`/public/registrations/${registrationId}`);
  return data;
}

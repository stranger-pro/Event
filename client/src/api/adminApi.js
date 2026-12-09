import api from './axios';

export async function loginAdmin(credentials) {
  const { data } = await api.post('/admin/login', credentials);
  return data;
}

export async function fetchAdminStats() {
  const { data } = await api.get('/admin/stats');
  return data;
}

export async function fetchAdminOrganizations(params = {}) {
  const { data } = await api.get('/admin/organizations', { params });
  return data;
}

export async function toggleAdminOrgStatus(orgId, isActive) {
  const { data } = await api.patch(`/admin/organizations/${orgId}/status`, {
    isActive,
  });
  return data;
}

export async function fetchAdminEvents(params = {}) {
  const { data } = await api.get('/admin/events', { params });
  return data;
}

export async function toggleAdminEventTakedown(eventId, isTakenDown) {
  const { data } = await api.patch(`/admin/events/${eventId}/takedown`, {
    isTakenDown,
  });
  return data;
}

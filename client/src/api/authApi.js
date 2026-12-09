import api from './axios';

export async function registerOrganization(formData) {
  const { data } = await api.post('/auth/register', formData);
  return data;
}

export async function loginOrganization(credentials) {
  const { data } = await api.post('/auth/login', credentials);
  return data;
}

export async function fetchCurrentOrganization() {
  const { data } = await api.get('/auth/me');
  return data;
}

export async function logoutOrganization() {
  const { data } = await api.post('/auth/logout');
  return data;
}


import api from './axios';

export async function fetchDashboardStats() {
  const { data } = await api.get('/dashboard/stats');
  return data;
}

export async function fetchDashboardEvents() {
  const { data } = await api.get('/dashboard/events');
  return data;
}

export async function fetchRecentRegistrations() {
  const { data } = await api.get('/dashboard/recent-registrations');
  return data;
}


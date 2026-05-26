/**
 * All HTTP calls to our API go through this file.
 * When we have a token, we add: Authorization: Bearer <token>
 */

async function parseJson(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || 'Request failed');
  }
  return data;
}

export async function register({ name, email, password }) {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email, password }),
  });
  return parseJson(res);
}

export async function login({ email, password }) {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  return parseJson(res);
}

export async function fetchMe(token) {
  const res = await fetch('/api/auth/me', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson(res);
}

export async function fetchTasks(token) {
  const res = await fetch('/api/tasks', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson(res);
}

export async function createTask(token, body) {
  const res = await fetch('/api/tasks', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  return parseJson(res);
}

export async function deleteTask(token, id) {
  const res = await fetch(`/api/tasks/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson(res);
}

export async function fetchAdminTasks(token) {
  const res = await fetch('/api/admin/tasks', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson(res);
}

export async function deleteAdminTask(token, id) {
  const res = await fetch(`/api/admin/tasks/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson(res);
}

export async function fetchAdminUsers(token) {
  const res = await fetch('/api/admin/users', {
    headers: { Authorization: `Bearer ${token}` },
  });
  return parseJson(res);
}

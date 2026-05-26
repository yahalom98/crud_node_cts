import { useEffect, useState } from 'react';
import { deleteAdminTask, fetchAdminTasks, fetchAdminUsers } from '../api';

export default function AdminPage({ token }) {
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');

  async function load() {
    setError('');
    try {
      const [taskList, userList] = await Promise.all([
        fetchAdminTasks(token),
        fetchAdminUsers(token),
      ]);
      setTasks(taskList);
      setUsers(userList);
    } catch (err) {
      setError(err.message);
    }
  }

  useEffect(() => {
    load();
  }, [token]);

  async function handleDeleteTask(id) {
    try {
      await deleteAdminTask(token, id);
      setTasks((prev) => prev.filter((t) => t._id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <h1>Admin dashboard</h1>
      <p className="hint">You can see every user&apos;s tasks and delete any of them.</p>

      {error && <p className="error">{error}</p>}

      <h2>All users ({users.length})</h2>
      <ul className="simple-list">
        {users.map((u) => (
          <li key={u._id}>
            {u.name} — {u.email} — <em>{u.role}</em>
          </li>
        ))}
      </ul>

      <h2>All tasks ({tasks.length})</h2>
      <ul className="task-list">
        {tasks.map((task) => (
          <li key={task._id}>
            <span>
              <strong>{task.title}</strong> — owner:{' '}
              {task.owner?.email || 'unknown'}
            </span>
            <button type="button" onClick={() => handleDeleteTask(task._id)}>
              Delete
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

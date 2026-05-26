import { useEffect, useState } from 'react';
import { createTask, deleteTask, fetchTasks } from '../api';

export default function TasksPage({ token, user }) {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function loadTasks() {
    setLoading(true);
    setError('');
    try {
      const list = await fetchTasks(token);
      setTasks(list);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTasks();
  }, [token]);

  async function handleCreate(e) {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      await createTask(token, { title: title.trim() });
      setTitle('');
      await loadTasks();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleDelete(id) {
    try {
      await deleteTask(token, id);
      setTasks((prev) => prev.filter((t) => t._id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section>
      <h1>My tasks</h1>
      <p className="hint">Logged in as {user?.email}. Only your tasks appear here.</p>

      <form className="row" onSubmit={handleCreate}>
        <input
          placeholder="New task title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button type="submit">Add task</button>
      </form>

      {error && <p className="error">{error}</p>}
      {loading && <p>Loading tasks…</p>}

      <ul className="task-list">
        {tasks.map((task) => (
          <li key={task._id}>
            <span>
              <strong>{task.title}</strong> — {task.status}
            </span>
            <button type="button" onClick={() => handleDelete(task._id)}>
              Delete
            </button>
          </li>
        ))}
      </ul>

      {!loading && tasks.length === 0 && <p>No tasks yet. Create one above.</p>}
    </section>
  );
}

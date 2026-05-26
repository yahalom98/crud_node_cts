import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { fetchMe } from './api';
import { clearToken, getToken, saveToken } from './authStorage';
import Navbar from './components/Navbar';
import AdminPage from './pages/AdminPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import TasksPage from './pages/TasksPage';

/**
 * BEGINNER PATTERN (no React Context):
 * - token and user live in App with useState
 * - child pages receive what they need via props (token, user, callbacks)
 * - PrivateRoute is a tiny component that checks token before showing a page
 */

function PrivateRoute({ token, children }) {
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  const [token, setToken] = useState(() => getToken());
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!getToken());

  useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    fetchMe(token)
      .then((me) => {
        if (!cancelled) setUser(me);
      })
      .catch(() => {
        if (!cancelled) handleLogout();
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  function handleLogin(newToken, newUser) {
    saveToken(newToken);
    setToken(newToken);
    setUser(newUser);
  }

  function handleLogout() {
    clearToken();
    setToken(null);
    setUser(null);
  }

  if (loading) {
    return <p className="center">Checking login…</p>;
  }

  return (
    <>
      <Navbar user={user} onLogout={handleLogout} />

      <main className="container">
        <Routes>
          <Route path="/" element={<Navigate to="/tasks" replace />} />

          <Route
            path="/login"
            element={
              token ? (
                <Navigate to="/tasks" replace />
              ) : (
                <LoginPage onLogin={handleLogin} />
              )
            }
          />

          <Route
            path="/register"
            element={
              token ? (
                <Navigate to="/tasks" replace />
              ) : (
                <RegisterPage />
              )
            }
          />

          <Route
            path="/tasks"
            element={
              <PrivateRoute token={token}>
                <TasksPage token={token} user={user} />
              </PrivateRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <PrivateRoute token={token}>
                {user?.role === 'admin' ? (
                  <AdminPage token={token} />
                ) : (
                  <p className="error">Admin only. Log in as admin@demo.com</p>
                )}
              </PrivateRoute>
            }
          />

          <Route path="*" element={<p>Page not found</p>} />
        </Routes>
      </main>
    </>
  );
}

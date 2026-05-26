import { Link } from 'react-router-dom';

export default function Navbar({ user, onLogout }) {
  return (
    <header className="navbar">
      <Link to="/" className="brand">
        Task Board Demo
      </Link>

      <nav>
        {user ? (
          <>
            <span className="user-label">Hi, {user.name}</span>
            <Link to="/tasks">My tasks</Link>
            {user.role === 'admin' && <Link to="/admin">Admin</Link>}
            <button type="button" className="btn-link" onClick={onLogout}>
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login">Login</Link>
            <Link to="/register">Register</Link>
          </>
        )}
      </nav>
    </header>
  );
}

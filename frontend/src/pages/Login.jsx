
// Purpose: Collect sign-in credentials, authenticate the user, and return them to their intended page.
import { useState } from 'react';
import { useAuth } from '../AuthContext';
import { useNavigate, useLocation } from 'react-router-dom';

export default function Login({ onSwitch }) {
  // Track entered credentials and display authentication errors.
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Submit credentials and redirect to the original destination or dashboard.
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    try {
      await login(email, password);

      const dest = location.state?.from || '/';
      navigate(dest, { replace: true });

    } catch (err) {
      setError(err.message);
    }
  };

  // Render the login form and any feedback from the authentication request.
  return (
    <div className="login-page">
      <div className="login-box">
        <h2>Welcome to JetTrack</h2>

        <p className="login-subtitle">
          Sign in to access your account
        </p>

        <form onSubmit={handleSubmit}>

          <label>Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email"
            required
          />

          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            required
          />

          <button type="submit">
            Login
          </button>

        </form>

        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}

      </div>

    </div>
  );
}

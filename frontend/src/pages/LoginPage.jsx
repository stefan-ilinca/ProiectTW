import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import styles from "./AuthForm.module.css";

// Controlled login form; after logging in, the user goes back to the page they asked for
export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // The page the user tried to open before the redirect
  const destination = location.state?.from?.pathname || "/";

  if (user) return <Navigate to={destination} replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    setSubmitting(true);
    try {
      await login(email, password);
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className={`panel create-panel ${styles.wrap}`}>
      <div className="section-header">
        <p className="section-label">ACCOUNT</p>
        <h2>Log in</h2>
      </div>
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            data-testid="login-email"
          />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            data-testid="login-password"
          />
        </label>
        {error && (
          <p className="error" role="alert" data-testid="login-error">
            {error}
          </p>
        )}
        <button
          type="submit"
          className="btn"
          disabled={submitting}
          data-testid="login-submit"
        >
          {submitting ? "Checking..." : "Log in"}
        </button>
      </form>
      <p className={styles.alt}>
        No account? <Link to="/register">Create one</Link>
      </p>
      <p className={styles.demo}>Demo account: ana@flowforge.local / password123</p>
    </section>
  );
}

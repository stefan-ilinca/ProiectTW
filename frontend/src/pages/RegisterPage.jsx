import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import styles from "./AuthForm.module.css";

const PASSWORD_MIN = 8;

// Controlled register form; the server checks everything again
export default function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to="/" replace />;

  // Returns the error message, or an empty string when the data is valid
  function validate() {
    if (!name.trim()) return "Name is required.";
    if (!email.includes("@")) return "Invalid email.";
    if (password.length < PASSWORD_MIN) {
      return `Password must have at least ${PASSWORD_MIN} characters.`;
    }
    if (password !== confirm) return "The passwords do not match.";
    return "";
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const message = validate();
    if (message) {
      setError(message);
      return;
    }
    setSubmitting(true);
    try {
      await register(name.trim(), email, password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err.message); // e.g. 409, the email is already used
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className={`panel create-panel ${styles.wrap}`}>
      <div className="section-header">
        <p className="section-label">ACCOUNT</p>
        <h2>Create account</h2>
      </div>
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <label>
          Name
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            data-testid="register-name"
          />
        </label>
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            data-testid="register-email"
          />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
            data-testid="register-password"
          />
        </label>
        <label>
          Confirm password
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
            data-testid="register-confirm"
          />
        </label>
        {error && (
          <p className="error" role="alert" data-testid="register-error">
            {error}
          </p>
        )}
        <button
          type="submit"
          className="btn"
          disabled={submitting}
          data-testid="register-submit"
        >
          {submitting ? "Creating..." : "Create account"}
        </button>
      </form>
      <p className={styles.alt}>
        Already have an account? <Link to="/login">Log in</Link>
      </p>
    </section>
  );
}

import { useState } from "react";
import { TRIGGERS } from "../constants.js";
import styles from "./WorkflowForm.module.css";

const TITLE_MAX = 100;
const EMPTY = { title: "", trigger: "webhook", category_id: null, active: false };

// Controlled form: React state is the source of truth for every field.
// Used both for creating (the list page) and for editing (the detail page):
// it starts from `initial`, validates and reports the data through onSubmit; it never calls fetch.
export default function WorkflowForm({
  categories = [],
  initial = EMPTY,
  onSubmit,
  submitLabel = "Create workflow",
  resetAfterSave = true,
  showStatus = false,
}) {
  const [title, setTitle] = useState(initial.title);
  const [trigger, setTrigger] = useState(initial.trigger);
  const [categoryId, setCategoryId] = useState(initial.category_id);
  const [active, setActive] = useState(initial.active);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Returns the error message, or an empty string when the data is valid
  function validate() {
    const t = title.trim();
    if (t === "") return "The workflow name is required.";
    if (t.length > TITLE_MAX) {
      return `The workflow name can have at most ${TITLE_MAX} characters.`;
    }
    if (!TRIGGERS.some((option) => option.value === trigger)) {
      return "Choose one of the available triggers.";
    }
    return "";
  }

  async function handleSubmit(e) {
    e.preventDefault(); // stops the page reload
    const message = validate();
    if (message) {
      setError(message);
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      // New workflows start inactive (the checkbox is shown only when editing).
      // The server sets the id and the creation date.
      await onSubmit({ title: title.trim(), trigger, category_id: categoryId, active });
      // Cleared only after the server confirmed the save
      if (resetAfterSave) {
        setTitle(EMPTY.title);
        setTrigger(EMPTY.trigger);
        setCategoryId(EMPTY.category_id);
        setActive(EMPTY.active);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      className={styles.form}
      onSubmit={handleSubmit}
      noValidate
      data-testid="form"
    >
      <label>
        Workflow name
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Lead qualification"
          maxLength={TITLE_MAX}
          aria-invalid={Boolean(error)}
          data-testid="form-title"
        />
      </label>
      <label>
        Trigger
        <select
          value={trigger}
          onChange={(e) => setTrigger(e.target.value)}
          data-testid="form-trigger"
        >
          {TRIGGERS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Category
        {/* select values are text; they are turned back into a number or null */}
        <select
          value={categoryId ?? ""}
          onChange={(e) =>
            setCategoryId(e.target.value === "" ? null : Number(e.target.value))
          }
          data-testid="form-category_id"
        >
          <option value="">No category</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      {showStatus && (
        <label className={styles.checkbox}>
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            data-testid="form-active"
          />
          Active
        </label>
      )}
      {error && (
        <p className="error" role="alert" data-testid="form-error">
          {error}
        </p>
      )}
      <button
        type="submit"
        className="btn"
        disabled={submitting}
        data-testid="form-submit"
      >
        {submitting ? "Saving..." : submitLabel}
      </button>
    </form>
  );
}

import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import WorkflowForm from "../components/WorkflowForm.jsx";
import {
  deleteWorkflow,
  fetchCategories,
  fetchWorkflow,
  updateWorkflow,
} from "../api.js";
import { TRIGGER_LABELS } from "../constants.js";
import styles from "./WorkflowDetailPage.module.css";

// Creation date in a readable form; older items may not have one
function formatDate(value) {
  if (!value) return "Not recorded";
  return new Date(value).toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

// One workflow, loaded from the server by the id in the address.
// Two modes, chosen by `editing`: the details, or the same form used for creating.
export default function WorkflowDetailPage() {
  const { id } = useParams(); // text from the URL, e.g. "3"
  const navigate = useNavigate();
  const [workflow, setWorkflow] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(false);

  // Runs again whenever the id in the address changes
  useEffect(() => {
    let ignore = false;

    // the two requests start at the same time
    Promise.all([fetchWorkflow(id), fetchCategories()])
      .then(([workflowData, categoryData]) => {
        if (!ignore) {
          setWorkflow(workflowData);
          setCategories(categoryData);
          setError(null); // an error from a previous id no longer applies
        }
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [id]);

  // The "Update" in CRUD. No try here: the error goes back to the form, which shows it.
  async function handleSave(changes) {
    const updated = await updateWorkflow(workflow.id, changes);
    setWorkflow(updated);
    setEditing(false);
  }

  async function handleDelete() {
    if (!window.confirm(`Delete "${workflow.title}"?`)) return;
    try {
      await deleteWorkflow(workflow.id);
      navigate("/"); // back to the list, this page no longer exists
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) {
    return (
      <p className="info" data-testid="loading">
        Loading workflow...
      </p>
    );
  }

  if (error && !workflow) {
    return (
      <section className={`panel ${styles.detail}`}>
        <p className="error" role="alert" data-testid="error">
          The workflow could not be loaded: {error}
        </p>
        <Link to="/" className={styles.back}>
          ← Back to workflows
        </Link>
      </section>
    );
  }

  const trigger = TRIGGER_LABELS[workflow.trigger];

  return (
    <section className={`panel ${styles.detail}`} data-testid="detail">
      <Link to="/" className={styles.back}>
        ← Back to workflows
      </Link>

      {editing ? (
        <>
          <div className="section-header">
            <p className="section-label">WORKFLOW #{workflow.id}</p>
            <h2>Edit workflow</h2>
          </div>
          <WorkflowForm
            categories={categories}
            initial={workflow}
            onSubmit={handleSave}
            submitLabel="Save"
            resetAfterSave={false}
            showStatus
          />
          <button className={styles.cancel} onClick={() => setEditing(false)}>
            Cancel
          </button>
        </>
      ) : (
        <>
          <div className="section-header">
            <p className="section-label">WORKFLOW #{workflow.id}</p>
            <h2
              className={workflow.active ? undefined : styles.inactive}
              data-testid="detail-title"
            >
              {workflow.title}
            </h2>
          </div>
          <dl className={styles.fields}>
            <dt>Trigger</dt>
            <dd>
              <span className={`badge badge-${workflow.trigger}`}>
                {trigger.icon} {trigger.label}
              </span>
              <p className={styles.note}>{trigger.description}</p>
            </dd>
            <dt>Category</dt>
            <dd>{workflow.category_name ?? "No category"}</dd>
            <dt>Status</dt>
            <dd>{workflow.active ? "Active" : "Inactive"}</dd>
            <dt>Created</dt>
            <dd>{formatDate(workflow.created_at)}</dd>
            <dt>ID</dt>
            <dd>{workflow.id}</dd>
          </dl>
          {error && (
            <p className="error" role="alert" data-testid="error">
              {error}
            </p>
          )}
          <div className={styles.actions}>
            <button
              className="btn"
              onClick={() => setEditing(true)}
              data-testid="detail-edit"
            >
              Edit
            </button>
            <button
              className="btn-danger"
              onClick={handleDelete}
              data-testid="detail-delete"
            >
              Delete
            </button>
          </div>
        </>
      )}
    </section>
  );
}

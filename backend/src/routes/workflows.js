import { Router } from "express";
import { pool } from "../db.js";
import { parseId, validateWorkflow } from "../validation.js";

const router = Router();

// Ownership rule: every query filters by req.user.id,
// that is by the id from the token, never by a user_id sent by the client.

// JOIN with categories, so the response also holds the category name.
// `trigger` is a reserved word, hence the backticks.
const SELECT_WORKFLOW = `
  SELECT w.id, w.title, w.active, w.\`trigger\`, w.category_id,
         c.name AS category_name, w.created_at
  FROM workflows w
  LEFT JOIN categories c ON c.id = w.category_id
`;

// MariaDB returns BOOLEAN as 0 or 1
function mapWorkflow(row) {
  return { ...row, active: Boolean(row.active) };
}

async function getWorkflow(id, userId) {
  const [rows] = await pool.query(
    `${SELECT_WORKFLOW} WHERE w.id = ? AND w.user_id = ?`,
    [id, userId]
  );
  return rows.length ? mapWorkflow(rows[0]) : null;
}

// Checks :id and loads the workflow, or answers with 400 / 404 and returns null
async function loadWorkflow(req, res) {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Invalid id" });
    return null;
  }
  const workflow = await getWorkflow(id, req.user.id);
  if (!workflow) {
    res.status(404).json({ error: "Workflow not found" });
    return null;
  }
  return workflow;
}

// GET /workflows (active first, then inactive; newest first within each group)
router.get("/", async (req, res) => {
  const [rows] = await pool.query(
    `${SELECT_WORKFLOW} WHERE w.user_id = ? ORDER BY w.active DESC, w.created_at DESC, w.id DESC`,
    [req.user.id]
  );
  res.json(rows.map(mapWorkflow));
});

// GET /workflows/:id
router.get("/:id", async (req, res) => {
  const workflow = await loadWorkflow(req, res);
  if (workflow) res.json(workflow);
});

// POST /workflows
router.post("/", async (req, res) => {
  const { errors, data } = validateWorkflow(req.body ?? {});
  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join("; ") });
  }
  // The question marks keep the data outside the SQL text: no SQL injection
  const [result] = await pool.query(
    `INSERT INTO workflows (user_id, category_id, title, active, \`trigger\`)
     VALUES (?, ?, ?, ?, ?)`,
    [req.user.id, data.category_id, data.title, data.active, data.trigger]
  );
  // id and created_at are set by the database; read back with the JOIN
  res.status(201).json(await getWorkflow(result.insertId, req.user.id));
});

// PATCH /workflows/:id (partial update)
router.patch("/:id", async (req, res) => {
  const workflow = await loadWorkflow(req, res);
  if (!workflow) return;

  const { errors, data } = validateWorkflow(req.body ?? {}, { partial: true });
  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join("; ") });
  }

  // Only the keys accepted by validateWorkflow, never names sent by the client
  const columns = Object.keys(data);
  if (columns.length === 0) {
    return res.status(400).json({ error: "Nothing to update" });
  }

  const set = columns.map((col) => `\`${col}\` = ?`).join(", ");
  await pool.query(
    `UPDATE workflows SET ${set} WHERE id = ? AND user_id = ?`,
    [...columns.map((col) => data[col]), workflow.id, req.user.id]
  );
  res.json(await getWorkflow(workflow.id, req.user.id));
});

// DELETE /workflows/:id
router.delete("/:id", async (req, res) => {
  const workflow = await loadWorkflow(req, res);
  if (!workflow) return;
  await pool.query("DELETE FROM workflows WHERE id = ? AND user_id = ?", [
    workflow.id,
    req.user.id,
  ]);
  res.status(204).end();
});

export default router;

import { Router } from "express";
import { parseId, validateWorkflow } from "../validation.js";

const router = Router();

// Stage 9: the data lives in memory and resets on restart (Stage 10 moves it to MariaDB)
let workflows = [
  { id: 1, title: "Lead Qualification", active: true, trigger: "webhook", createdAt: "2026-10-02T09:15:00.000Z" },
  { id: 2, title: "Daily Sales Report", active: true, trigger: "schedule", createdAt: "2026-10-05T07:30:00.000Z" },
  { id: 3, title: "Customer Data Sync", active: false, trigger: "manual", createdAt: "2026-10-09T13:45:00.000Z" },
  { id: 4, title: "Weekly Invoice Reminder", active: true, trigger: "schedule", createdAt: "2026-10-14T08:00:00.000Z" },
  { id: 5, title: "Support Ticket Escalation", active: false, trigger: "webhook", createdAt: "2026-10-20T16:20:00.000Z" },
];
let nextId = 6;

// Checks :id and finds the workflow, or answers with 400 / 404 and returns -1
function findIndex(req, res) {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Invalid id" });
    return -1;
  }
  const index = workflows.findIndex((w) => w.id === id);
  if (index === -1) {
    res.status(404).json({ error: "Workflow not found" });
  }
  return index;
}

// GET /workflows
router.get("/", (req, res) => {
  res.json(workflows);
});

// GET /workflows/:id
router.get("/:id", (req, res) => {
  const index = findIndex(req, res);
  if (index === -1) return;
  res.json(workflows[index]);
});

// POST /workflows
router.post("/", (req, res) => {
  const { errors, data } = validateWorkflow(req.body ?? {});
  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join("; ") });
  }
  // id and createdAt are set by the server, never taken from the client
  const workflow = { id: nextId++, ...data, createdAt: new Date().toISOString() };
  workflows.push(workflow);
  res.status(201).json(workflow);
});

// PATCH /workflows/:id (partial update)
router.patch("/:id", (req, res) => {
  const index = findIndex(req, res);
  if (index === -1) return;
  const { errors, data } = validateWorkflow(req.body ?? {}, { partial: true });
  if (errors.length > 0) {
    return res.status(400).json({ error: errors.join("; ") });
  }
  workflows[index] = { ...workflows[index], ...data };
  res.json(workflows[index]);
});

// DELETE /workflows/:id
router.delete("/:id", (req, res) => {
  const index = findIndex(req, res);
  if (index === -1) return;
  workflows.splice(index, 1);
  res.status(204).end();
});

export default router;

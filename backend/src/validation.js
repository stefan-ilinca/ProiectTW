// Server side validation: data from the client is never trusted.
// The values must match TRIGGERS in frontend/src/constants.js and the ENUM in database/schema.sql.
export const TRIGGERS = ["webhook", "schedule", "manual"];
const TITLE_MAX = 100;
const DEFAULT_TRIGGER = "webhook";

// partial = true for PATCH (only the fields that were sent are checked).
// Returns the error list and `data`, which holds only the known fields, already cleaned;
// anything else in the body (id, created_at, user_id...) is ignored.
// The keys of `data` are also the column names used by PATCH.
export function validateWorkflow(body, { partial = false } = {}) {
  const errors = [];
  const data = {};

  if (!partial || body.title !== undefined) {
    if (typeof body.title !== "string" || body.title.trim() === "") {
      errors.push("title is required");
    } else if (body.title.trim().length > TITLE_MAX) {
      errors.push(`title can have at most ${TITLE_MAX} characters`);
    } else {
      data.title = body.title.trim();
    }
  }

  if (!partial || body.trigger !== undefined) {
    const trigger = body.trigger ?? DEFAULT_TRIGGER;
    if (!TRIGGERS.includes(trigger)) {
      errors.push(`trigger must be one of: ${TRIGGERS.join(", ")}`);
    } else {
      data.trigger = trigger;
    }
  }

  if (body.active !== undefined) {
    if (typeof body.active !== "boolean") {
      errors.push("active must be true or false");
    } else {
      data.active = body.active;
    }
  } else if (!partial) {
    data.active = false; // new workflows start inactive
  }

  // null or missing means no category; whether the id exists is checked by the
  // foreign key in the database (ER_NO_REFERENCED_ROW_2, turned into 400 in app.js)
  if (!partial || body.category_id !== undefined) {
    const c = body.category_id ?? null;
    if (c !== null && (!Number.isInteger(c) || c <= 0)) {
      errors.push("category_id must be a valid id or null");
    } else {
      data.category_id = c;
    }
  }

  return { errors, data };
}

// Ids in the URL arrive as text; only positive integers are accepted
export function parseId(value) {
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

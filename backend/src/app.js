import express from "express";
import cors from "cors";
import workflowsRouter from "./routes/workflows.js";
import categoriesRouter from "./routes/categories.js";
import authRouter from "./routes/auth.js";
import { requireAuth } from "./middleware/auth.js";

const app = express();

// CORS: the browser blocks requests from :5173 to :3001
// unless the server says explicitly that it allows them
app.use(cors({ origin: process.env.CORS_ORIGIN || "http://localhost:5173" }));

// Turns the JSON body of the request into req.body
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/auth", authRouter);
// Everything under /workflows needs a valid token
app.use("/workflows", requireAuth, workflowsRouter);
app.use("/categories", categoriesRouter);

// Unknown route
app.use((req, res) => {
  res.status(404).json({ error: "Route not found" });
});

// Central error handling (Express 5 also sends async errors here).
// Express recognises it by its four parameters, so `next` stays even if unused.
app.use((err, req, res, next) => {
  // Invalid foreign key, for example a category_id that does not exist
  if (err.code === "ER_NO_REFERENCED_ROW_2") {
    return res.status(400).json({ error: "Category not found" });
  }
  const status = err.status || 500;
  if (status === 500) console.error(err);
  // a body that is not valid JSON comes from express.json() with status 400
  const message =
    status === 500
      ? "Internal server error"
      : err.type === "entity.parse.failed"
        ? "Request body is not valid JSON"
        : err.message;
  res.status(status).json({ error: message });
});

export default app;

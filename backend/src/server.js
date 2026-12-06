import "dotenv/config"; // loads .env into process.env
import app from "./app.js";
import { pool } from "./db.js";

const PORT = Number(process.env.PORT) || 3001;

// Check the database connection before accepting requests
try {
  await pool.query("SELECT 1");
  console.log("Connected to MariaDB");
} catch (err) {
  // with localhost Node tries both ::1 and 127.0.0.1, and the combined error has no message
  console.error("Cannot connect to the database:", err.message || err.code);
  process.exit(1);
}

app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
});

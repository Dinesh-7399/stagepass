import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ 
  path: path.resolve(__dirname, "../../../../.env") 
});

// Also load the DB package .env if it exists for local overrides
dotenv.config({ 
  path: path.resolve(__dirname, "../../../../packages/db/.env") 
});


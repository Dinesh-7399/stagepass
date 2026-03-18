import path from "node:path"
import { defineConfig } from "prisma/config"
import dotenv from "dotenv"

dotenv.config({
  path: path.resolve(process.cwd(), ".env"),
})

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not defined")
}

export default defineConfig({
  earlyAccess: true,

  schema: path.join(process.cwd(), "prisma/schema.prisma"),

  // ✅ THIS is what you were missing
  datasource: {
    url: process.env.DATABASE_URL,
  },

  migrate: {
    async adapter() {
      const { PrismaPg } = await import("@prisma/adapter-pg")
      const { default: pg } = await import("pg")

      const pool = new pg.Pool({
        connectionString: process.env.DATABASE_URL,
      })

      return new PrismaPg(pool)
    },
  },
})
// Re-export the shared prisma instance from packages/db
// Never instantiate PrismaClient directly in app code
export { prisma } from "@stagepass/db";

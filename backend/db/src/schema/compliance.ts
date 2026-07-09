import { pgTable, text, serial, integer, timestamp, pgEnum, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { organizationsTable } from "./users";

export const complianceCategoryEnum = pgEnum("compliance_category", [
  "gst", "income_tax", "tds", "roc", "mca", "payroll", "other"
]);
export const complianceStatusEnum = pgEnum("compliance_status", ["pending", "in_progress", "completed", "overdue"]);
export const priorityEnum = pgEnum("priority", ["low", "medium", "high", "critical"]);

export const complianceTasksTable = pgTable("compliance_tasks", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => organizationsTable.id).notNull(),
  title: text("title").notNull(),
  description: text("description"),
  category: complianceCategoryEnum("category").notNull(),
  dueDate: date("due_date").notNull(),
  status: complianceStatusEnum("status").notNull().default("pending"),
  priority: priorityEnum("priority").notNull().default("medium"),
  penalty: text("penalty"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertComplianceTaskSchema = createInsertSchema(complianceTasksTable).omit({ id: true, createdAt: true });

export type ComplianceTask = typeof complianceTasksTable.$inferSelect;
export type InsertComplianceTask = z.infer<typeof insertComplianceTaskSchema>;

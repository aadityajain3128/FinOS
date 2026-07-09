import { pgTable, text, serial, integer, timestamp, pgEnum, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { organizationsTable } from "./users";

export const reportTypeEnum = pgEnum("report_type", [
  "p_and_l", "balance_sheet", "cash_flow", "tax_summary", "gst_summary",
  "audit_report", "compliance_report", "business_health", "investor_report", "tds_summary"
]);
export const reportStatusEnum = pgEnum("report_status", ["generating", "completed", "failed"]);

export const generatedReportsTable = pgTable("generated_reports", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => organizationsTable.id).notNull(),
  reportType: reportTypeEnum("report_type").notNull(),
  title: text("title").notNull(),
  period: text("period").notNull(),
  fromDate: text("from_date"),
  toDate: text("to_date"),
  content: jsonb("content"),
  aiSummary: text("ai_summary"),
  status: reportStatusEnum("status").notNull().default("generating"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertGeneratedReportSchema = createInsertSchema(generatedReportsTable).omit({ id: true, createdAt: true });

export type GeneratedReport = typeof generatedReportsTable.$inferSelect;
export type InsertGeneratedReport = z.infer<typeof insertGeneratedReportSchema>;

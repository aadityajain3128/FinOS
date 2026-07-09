import { pgTable, text, serial, integer, timestamp, numeric, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { organizationsTable } from "./users";

export const auditStatusEnum = pgEnum("audit_status", ["in_progress", "completed", "reviewed"]);
export const riskLevelEnum = pgEnum("risk_level", ["low", "medium", "high", "critical"]);
export const anomalyTypeEnum = pgEnum("anomaly_type", [
  "duplicate_transaction", "unusual_amount", "round_tripping",
  "missing_documentation", "timing_anomaly"
]);
export const anomalyStatusEnum = pgEnum("anomaly_status", ["open", "investigating", "resolved", "false_positive"]);

export const auditReportsTable = pgTable("audit_reports", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => organizationsTable.id).notNull(),
  title: text("title").notNull(),
  period: text("period").notNull(),
  riskScore: numeric("risk_score", { precision: 5, scale: 2 }).notNull().default("0"),
  riskLevel: riskLevelEnum("risk_level").notNull().default("low"),
  status: auditStatusEnum("status").notNull().default("in_progress"),
  findings: integer("findings").notNull().default(0),
  recommendations: integer("recommendations").notNull().default(0),
  summary: text("summary"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const anomaliesTable = pgTable("anomalies", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => organizationsTable.id).notNull(),
  type: anomalyTypeEnum("type").notNull(),
  description: text("description").notNull(),
  severity: riskLevelEnum("severity").notNull(),
  amount: numeric("amount", { precision: 15, scale: 2 }),
  status: anomalyStatusEnum("status").notNull().default("open"),
  detectedAt: timestamp("detected_at").defaultNow().notNull(),
});

export const insertAuditReportSchema = createInsertSchema(auditReportsTable).omit({ id: true, createdAt: true });
export const insertAnomalySchema = createInsertSchema(anomaliesTable).omit({ id: true, detectedAt: true });

export type AuditReport = typeof auditReportsTable.$inferSelect;
export type Anomaly = typeof anomaliesTable.$inferSelect;

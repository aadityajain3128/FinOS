import { pgTable, text, serial, integer, timestamp, pgEnum, jsonb, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { organizationsTable } from "./users";

export const integrationTypeEnum = pgEnum("integration_type", [
  "bank_feed", "gst_portal", "tally", "quickbooks", "excel_import",
  "csv_import", "zohobooks", "sap", "erp_custom", "payment_gateway"
]);
export const integrationStatusEnum = pgEnum("integration_status", ["active", "inactive", "error", "syncing"]);

export const integrationSourcesTable = pgTable("integration_sources", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => organizationsTable.id).notNull(),
  name: text("name").notNull(),
  type: integrationTypeEnum("type").notNull(),
  status: integrationStatusEnum("status").notNull().default("inactive"),
  config: jsonb("config"),
  lastSyncAt: timestamp("last_sync_at"),
  syncCount: integer("sync_count").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const importJobsTable = pgTable("import_jobs", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => organizationsTable.id).notNull(),
  sourceId: integer("source_id"),
  fileName: text("file_name").notNull(),
  rawData: jsonb("raw_data"),
  recordCount: integer("record_count").notNull().default(0),
  importedCount: integer("imported_count").notNull().default(0),
  failedCount: integer("failed_count").notNull().default(0),
  status: text("status").notNull().default("pending"),
  errors: jsonb("errors"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertIntegrationSourceSchema = createInsertSchema(integrationSourcesTable).omit({ id: true, createdAt: true, lastSyncAt: true });
export const insertImportJobSchema = createInsertSchema(importJobsTable).omit({ id: true, createdAt: true });

export type IntegrationSource = typeof integrationSourcesTable.$inferSelect;
export type ImportJob = typeof importJobsTable.$inferSelect;
export type InsertIntegrationSource = z.infer<typeof insertIntegrationSourceSchema>;

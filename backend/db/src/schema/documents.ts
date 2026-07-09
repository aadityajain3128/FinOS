import { pgTable, text, serial, integer, timestamp, numeric, pgEnum, jsonb, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { organizationsTable } from "./users";

export const documentTypeEnum = pgEnum("document_type", [
  "invoice", "receipt", "bank_statement", "gst_certificate", "pan_card",
  "balance_sheet", "profit_and_loss", "cash_flow_statement", "contract",
  "tax_document", "tds_certificate", "audit_report", "other"
]);
export const documentStatusEnum = pgEnum("document_status", ["uploaded", "processing", "processed", "failed"]);

export const documentsTable = pgTable("documents", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => organizationsTable.id).notNull(),
  fileName: text("file_name").notNull(),
  documentType: documentTypeEnum("document_type").notNull(),
  status: documentStatusEnum("status").notNull().default("uploaded"),
  extractedData: jsonb("extracted_data"),
  gstin: text("gstin"),
  pan: text("pan"),
  totalAmount: numeric("total_amount", { precision: 15, scale: 2 }),
  vendorName: text("vendor_name"),
  invoiceDate: text("invoice_date"),
  fileUrl: text("file_url"),
  ocrText: text("ocr_text"),
  confidence: numeric("confidence", { precision: 5, scale: 4 }),
  aiSummary: text("ai_summary"),
  isDuplicate: boolean("is_duplicate").notNull().default(false),
  duplicateOfId: integer("duplicate_of_id"),
  entities: jsonb("entities"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertDocumentSchema = createInsertSchema(documentsTable).omit({ id: true, createdAt: true });

export type Document = typeof documentsTable.$inferSelect;
export type InsertDocument = z.infer<typeof insertDocumentSchema>;

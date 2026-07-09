import { pgTable, text, serial, integer, timestamp, numeric, pgEnum, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { organizationsTable } from "./users";

export const gstReturnTypeEnum = pgEnum("gst_return_type", ["GSTR1", "GSTR3B", "GSTR9", "GSTR2A", "GSTR2B", "GSTR9C"]);
export const gstReturnStatusEnum = pgEnum("gst_return_status", ["draft", "ready", "filed", "late_filed"]);
export const gstInvoiceTypeEnum = pgEnum("gst_invoice_type", ["B2B", "B2C", "export", "import"]);

export const gstReturnsTable = pgTable("gst_returns", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => organizationsTable.id).notNull(),
  returnType: gstReturnTypeEnum("return_type").notNull(),
  taxPeriod: text("tax_period").notNull(),
  gstin: text("gstin"),
  status: gstReturnStatusEnum("status").notNull().default("draft"),
  totalTaxableValue: numeric("total_taxable_value", { precision: 15, scale: 2 }),
  totalIgst: numeric("total_igst", { precision: 15, scale: 2 }),
  totalCgst: numeric("total_cgst", { precision: 15, scale: 2 }),
  totalSgst: numeric("total_sgst", { precision: 15, scale: 2 }),
  itcClaimed: numeric("itc_claimed", { precision: 15, scale: 2 }),
  dueDate: date("due_date"),
  filedAt: timestamp("filed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const gstInvoicesTable = pgTable("gst_invoices", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => organizationsTable.id).notNull(),
  invoiceNumber: text("invoice_number").notNull(),
  partyName: text("party_name").notNull(),
  partyGstin: text("party_gstin"),
  invoiceDate: date("invoice_date").notNull(),
  taxableValue: numeric("taxable_value", { precision: 15, scale: 2 }).notNull(),
  igst: numeric("igst", { precision: 15, scale: 2 }).notNull().default("0"),
  cgst: numeric("cgst", { precision: 15, scale: 2 }).notNull().default("0"),
  sgst: numeric("sgst", { precision: 15, scale: 2 }).notNull().default("0"),
  invoiceType: gstInvoiceTypeEnum("invoice_type").notNull().default("B2B"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertGstReturnSchema = createInsertSchema(gstReturnsTable).omit({ id: true, createdAt: true, filedAt: true });
export const insertGstInvoiceSchema = createInsertSchema(gstInvoicesTable).omit({ id: true, createdAt: true });

export type GstReturn = typeof gstReturnsTable.$inferSelect;
export type InsertGstReturn = z.infer<typeof insertGstReturnSchema>;
export type GstInvoice = typeof gstInvoicesTable.$inferSelect;

import { pgTable, text, serial, integer, timestamp, numeric, pgEnum, date } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { organizationsTable } from "./users";

export const taxFilingTypeEnum = pgEnum("tax_filing_type", ["ITR1", "ITR2", "ITR3", "ITR4", "ITR5", "ITR6", "ITR7"]);
export const taxFilingStatusEnum = pgEnum("tax_filing_status", ["draft", "in_review", "filed", "acknowledged"]);
export const tdsStatusEnum = pgEnum("tds_status", ["deducted", "deposited", "filed"]);

export const taxFilingsTable = pgTable("tax_filings", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => organizationsTable.id).notNull(),
  filingType: taxFilingTypeEnum("filing_type").notNull(),
  financialYear: text("financial_year").notNull(),
  assessmentYear: text("assessment_year"),
  status: taxFilingStatusEnum("status").notNull().default("draft"),
  grossIncome: numeric("gross_income", { precision: 15, scale: 2 }),
  taxableIncome: numeric("taxable_income", { precision: 15, scale: 2 }),
  taxLiability: numeric("tax_liability", { precision: 15, scale: 2 }),
  refundAmount: numeric("refund_amount", { precision: 15, scale: 2 }),
  filedAt: timestamp("filed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const tdsEntriesTable = pgTable("tds_entries", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => organizationsTable.id).notNull(),
  section: text("section").notNull(),
  payeeName: text("payee_name").notNull(),
  pan: text("pan"),
  amount: numeric("amount", { precision: 15, scale: 2 }).notNull(),
  tdsRate: numeric("tds_rate", { precision: 5, scale: 2 }).notNull(),
  tdsAmount: numeric("tds_amount", { precision: 15, scale: 2 }).notNull(),
  quarter: text("quarter").notNull(),
  status: tdsStatusEnum("status").notNull().default("deducted"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertTaxFilingSchema = createInsertSchema(taxFilingsTable).omit({ id: true, createdAt: true, filedAt: true });
export const insertTdsEntrySchema = createInsertSchema(tdsEntriesTable).omit({ id: true, createdAt: true });

export type TaxFiling = typeof taxFilingsTable.$inferSelect;
export type InsertTaxFiling = z.infer<typeof insertTaxFilingSchema>;
export type TdsEntry = typeof tdsEntriesTable.$inferSelect;

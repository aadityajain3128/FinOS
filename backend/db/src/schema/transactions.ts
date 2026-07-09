import { pgTable, text, serial, integer, timestamp, numeric, pgEnum, date, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { organizationsTable } from "./users";

export const transactionTypeEnum = pgEnum("transaction_type", ["credit", "debit"]);
export const transactionCategoryEnum = pgEnum("transaction_category", [
  "revenue", "expense", "asset", "liability", "tax", "tds", "gst", "payroll", "loan", "investment", "other"
]);

export const transactionsTable = pgTable("transactions", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => organizationsTable.id).notNull(),
  date: date("date").notNull(),
  description: text("description").notNull(),
  amount: numeric("amount", { precision: 15, scale: 2 }).notNull(),
  type: transactionTypeEnum("type").notNull(),
  category: transactionCategoryEnum("category").notNull().default("other"),
  partyName: text("party_name"),
  partyGstin: text("party_gstin"),
  reference: text("reference"),
  bankAccount: text("bank_account"),
  reconciled: boolean("reconciled").notNull().default(false),
  documentId: integer("document_id"),
  journalEntryId: integer("journal_entry_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertTransactionSchema = createInsertSchema(transactionsTable).omit({ id: true, createdAt: true });

export type Transaction = typeof transactionsTable.$inferSelect;
export type InsertTransaction = z.infer<typeof insertTransactionSchema>;

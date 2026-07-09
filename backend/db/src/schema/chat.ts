import { pgTable, text, serial, integer, timestamp, numeric, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { organizationsTable, usersTable } from "./users";

export const agentTypeEnum = pgEnum("agent_type", [
  "general", "tax", "gst", "audit", "accounting", "compliance", "advisory"
]);
export const messageRoleEnum = pgEnum("message_role", ["user", "assistant", "system"]);

export const conversationsTable = pgTable("conversations", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id").references(() => organizationsTable.id).notNull(),
  userId: integer("user_id").references(() => usersTable.id),
  title: text("title").notNull(),
  agentType: agentTypeEnum("agent_type").notNull().default("general"),
  messageCount: integer("message_count").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const messagesTable = pgTable("messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id").references(() => conversationsTable.id).notNull(),
  role: messageRoleEnum("role").notNull(),
  content: text("content").notNull(),
  confidence: numeric("confidence", { precision: 4, scale: 3 }),
  citations: text("citations"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertConversationSchema = createInsertSchema(conversationsTable).omit({ id: true, createdAt: true, updatedAt: true, messageCount: true });
export const insertMessageSchema = createInsertSchema(messagesTable).omit({ id: true, createdAt: true });

export type Conversation = typeof conversationsTable.$inferSelect;
export type Message = typeof messagesTable.$inferSelect;

import { pgTable, text, integer, timestamp, decimal, jsonb, serial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const syncLogs = pgTable("sync_logs", {
  id: serial("id").primaryKey(),
  givebutterTxnId: text("givebutter_txn_id").notNull().unique(),
  etapAccountRef: text("etap_account_ref"),
  etapGiftId: text("etap_gift_id"),
  donorEmail: text("donor_email"),
  donorName: text("donor_name"),
  amount: decimal("amount", { precision: 10, scale: 2 }),
  status: text("status").notNull(), // 'success', 'error', 'pending', 'duplicate'
  errorMessage: text("error_message"),
  syncedAt: timestamp("synced_at").notNull().defaultNow(),
  metadata: jsonb("metadata"), // Store full transaction data for debugging
});

export const etapCache = pgTable("etap_cache", {
  id: serial("id").primaryKey(),
  cacheType: text("cache_type").notNull(), // 'funds', 'campaigns', 'udfs'
  cacheKey: text("cache_key").notNull(), // e.g., "General Operating"
  cacheValue: text("cache_value").notNull(), // e.g., fund ID "1"
  metadata: jsonb("metadata"), // Full API response
  lastUpdated: timestamp("last_updated").notNull().defaultNow(),
});

export const appConfig = pgTable("app_config", {
  id: serial("id").primaryKey(),
  configKey: text("config_key").notNull().unique(),
  configValue: text("config_value").notNull(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const fieldMappings = pgTable("field_mappings", {
  id: serial("id").primaryKey(),
  sourceField: text("source_field").notNull(),
  targetField: text("target_field").notNull(),
  mappingType: text("mapping_type").notNull(), // 'direct', 'lookup', 'transform'
  category: text("category").notNull(), // 'contact', 'gift', 'udf'
  transform: text("transform"),
  lookupTable: text("lookup_table"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Insert schemas
export const insertSyncLogSchema = createInsertSchema(syncLogs).omit({
  id: true,
  syncedAt: true,
});

export const insertEtapCacheSchema = createInsertSchema(etapCache).omit({
  id: true,
  lastUpdated: true,
});

export const insertAppConfigSchema = createInsertSchema(appConfig).omit({
  id: true,
  updatedAt: true,
});

export const insertFieldMappingSchema = createInsertSchema(fieldMappings).omit({
  id: true,
  createdAt: true,
});

// Types
export type SyncLog = typeof syncLogs.$inferSelect;
export type InsertSyncLog = z.infer<typeof insertSyncLogSchema>;

export type EtapCache = typeof etapCache.$inferSelect;
export type InsertEtapCache = z.infer<typeof insertEtapCacheSchema>;

export type AppConfig = typeof appConfig.$inferSelect;
export type InsertAppConfig = z.infer<typeof insertAppConfigSchema>;

export type FieldMapping = typeof fieldMappings.$inferSelect;
export type InsertFieldMapping = z.infer<typeof insertFieldMappingSchema>;

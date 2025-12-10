import { 
  syncLogs, 
  etapCache, 
  appConfig,
  fieldMappings,
  type SyncLog, 
  type InsertSyncLog,
  type EtapCache,
  type InsertEtapCache,
  type AppConfig,
  type InsertAppConfig,
  type FieldMapping,
  type InsertFieldMapping
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte } from "drizzle-orm";

export interface IStorage {
  // Sync Logs
  createSyncLog(log: InsertSyncLog): Promise<SyncLog>;
  getSyncLogByTxnId(txnId: string): Promise<SyncLog | undefined>;
  getRecentSyncLogs(limit: number): Promise<SyncLog[]>;
  getSyncLogsByStatus(status: string): Promise<SyncLog[]>;
  getSyncLogsSince(date: Date): Promise<SyncLog[]>;
  
  // eTapestry Cache
  getCacheValue(type: string, key: string): Promise<string | undefined>;
  setCacheValue(cache: InsertEtapCache): Promise<EtapCache>;
  getAllCacheByType(type: string): Promise<EtapCache[]>;
  clearCacheByType(type: string): Promise<void>;
  
  // App Config
  getConfig(key: string): Promise<string | undefined>;
  setConfig(config: InsertAppConfig): Promise<AppConfig>;
  
  // Field Mappings
  getAllFieldMappings(): Promise<FieldMapping[]>;
  createFieldMapping(mapping: InsertFieldMapping): Promise<FieldMapping>;
  deleteFieldMapping(id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // Sync Logs
  async createSyncLog(log: InsertSyncLog): Promise<SyncLog> {
    const [syncLog] = await db
      .insert(syncLogs)
      .values(log)
      .returning();
    return syncLog;
  }

  async getSyncLogByTxnId(txnId: string): Promise<SyncLog | undefined> {
    const [log] = await db
      .select()
      .from(syncLogs)
      .where(eq(syncLogs.givebutterTxnId, txnId));
    return log || undefined;
  }

  async getRecentSyncLogs(limit: number = 20): Promise<SyncLog[]> {
    return await db
      .select()
      .from(syncLogs)
      .orderBy(desc(syncLogs.syncedAt))
      .limit(limit);
  }

  async getSyncLogsByStatus(status: string): Promise<SyncLog[]> {
    return await db
      .select()
      .from(syncLogs)
      .where(eq(syncLogs.status, status))
      .orderBy(desc(syncLogs.syncedAt));
  }

  async getSyncLogsSince(date: Date): Promise<SyncLog[]> {
    return await db
      .select()
      .from(syncLogs)
      .where(gte(syncLogs.syncedAt, date))
      .orderBy(desc(syncLogs.syncedAt));
  }

  // eTapestry Cache
  async getCacheValue(type: string, key: string): Promise<string | undefined> {
    const [cache] = await db
      .select()
      .from(etapCache)
      .where(and(
        eq(etapCache.cacheType, type),
        eq(etapCache.cacheKey, key)
      ));
    return cache?.cacheValue;
  }

  async setCacheValue(cache: InsertEtapCache): Promise<EtapCache> {
    const [result] = await db
      .insert(etapCache)
      .values(cache)
      .onConflictDoNothing()
      .returning();
    return result;
  }

  async getAllCacheByType(type: string): Promise<EtapCache[]> {
    return await db
      .select()
      .from(etapCache)
      .where(eq(etapCache.cacheType, type));
  }

  async clearCacheByType(type: string): Promise<void> {
    await db
      .delete(etapCache)
      .where(eq(etapCache.cacheType, type));
  }

  // App Config
  async getConfig(key: string): Promise<string | undefined> {
    const [config] = await db
      .select()
      .from(appConfig)
      .where(eq(appConfig.configKey, key));
    return config?.configValue;
  }

  async setConfig(config: InsertAppConfig): Promise<AppConfig> {
    const [result] = await db
      .insert(appConfig)
      .values(config)
      .onConflictDoUpdate({
        target: appConfig.configKey,
        set: { 
          configValue: config.configValue,
          updatedAt: new Date()
        }
      })
      .returning();
    return result;
  }

  // Field Mappings
  async getAllFieldMappings(): Promise<FieldMapping[]> {
    return await db.select().from(fieldMappings);
  }

  async createFieldMapping(mapping: InsertFieldMapping): Promise<FieldMapping> {
    const [result] = await db
      .insert(fieldMappings)
      .values(mapping)
      .returning();
    return result;
  }

  async deleteFieldMapping(id: number): Promise<void> {
    await db.delete(fieldMappings).where(eq(fieldMappings.id, id));
  }
}

export const storage = new DatabaseStorage();

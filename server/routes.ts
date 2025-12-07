import type { Express } from "express";
import { ETapestryAPI } from './api/etapestry';
import { GivebutterAPI } from './api/givebutter';
import { CacheService } from './services/cacheService';
import { SyncService } from './services/syncService';
import { storage } from './storage';

// Singleton instances (initialized in server setup)
let etapAPI: ETapestryAPI;
let givebutterAPI: GivebutterAPI;
let cacheService: CacheService;
let syncService: SyncService;

export function initializeServices() {
  const ETAP_API_KEY = process.env.ETAPESTRY_API_KEY || '';
  const ETAP_DATABASE_ID = process.env.ETAPESTRY_DATABASE_ID || '';
  const GB_API_KEY = process.env.GIVEBUTTER_API_KEY || '';
  
  if (!ETAP_API_KEY || !ETAP_DATABASE_ID) {
    console.warn('[WARNING] ETAPESTRY_API_KEY or ETAPESTRY_DATABASE_ID not set. eTapestry integration will not work.');
  }
  
  if (!GB_API_KEY) {
    console.warn('[WARNING] GIVEBUTTER_API_KEY not set. Givebutter integration will not work.');
  }

  etapAPI = new ETapestryAPI(ETAP_API_KEY, ETAP_DATABASE_ID);
  givebutterAPI = new GivebutterAPI(GB_API_KEY);
  cacheService = new CacheService(etapAPI);
  syncService = new SyncService(etapAPI, cacheService);

  return { etapAPI, givebutterAPI, cacheService, syncService };
}

export function registerRoutes(app: Express) {
  // Webhook endpoint for Givebutter
  app.post("/api/webhook/givebutter", async (req, res) => {
    try {
      const webhookSecret = process.env.GIVEBUTTER_WEBHOOK_SECRET || '';
      const signature = req.headers['x-givebutter-signature'] as string;
      const payload = JSON.stringify(req.body);

      // Validate webhook signature
      if (webhookSecret && signature) {
        const isValid = GivebutterAPI.validateWebhookSignature(payload, signature, webhookSecret);
        if (!isValid) {
          console.error('[Webhook] Invalid signature');
          return res.status(401).json({ error: 'Invalid signature' });
        }
      }

      const event = req.body;
      console.log('[Webhook] Received event:', event.type || 'unknown');

      // Queue the sync job (for now, sync synchronously)
      if (event.type === 'donation.created' || event.type === 'transaction.created') {
        const transaction = event.data;
        
        // Process async (don't wait for completion)
        syncService.syncTransaction(transaction).catch((error) => {
          console.error('[Webhook] Sync error:', error);
        });
      }

      // Always return 200 OK immediately
      res.status(200).json({ received: true });
    } catch (error: any) {
      console.error('[Webhook] Error processing webhook:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Get dashboard stats
  app.get("/api/stats", async (req, res) => {
    try {
      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      const [recentLogs, todayLogs, weekLogs] = await Promise.all([
        storage.getRecentSyncLogs(20),
        storage.getSyncLogsSince(todayStart),
        storage.getSyncLogsSince(weekStart),
      ]);

      const todaySuccess = todayLogs.filter(l => l.status === 'success').length;
      const weekSuccess = weekLogs.filter(l => l.status === 'success').length;
      const totalSuccess = recentLogs.filter(l => l.status === 'success').length;

      res.json({
        today: todaySuccess,
        week: weekSuccess,
        total: totalSuccess,
        recent: recentLogs.map(log => ({
          id: log.id,
          email: log.donorEmail,
          amount: parseFloat(log.amount || '0'),
          status: log.status,
          syncedAt: log.syncedAt,
        })),
      });
    } catch (error: any) {
      console.error('[API] Error fetching stats:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Manual sync trigger
  app.post("/api/sync/manual", async (req, res) => {
    try {
      console.log('[API] Manual sync triggered');
      
      // Get transactions from last 24 hours
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const transactions = await givebutterAPI.getTransactions(oneDayAgo, 100);

      if (transactions.length === 0) {
        return res.json({ message: 'No new transactions to sync', count: 0 });
      }

      // Sync all transactions
      const result = await syncService.syncTransactions(transactions);

      res.json({
        message: 'Sync completed',
        ...result,
      });
    } catch (error: any) {
      console.error('[API] Error in manual sync:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Get sync logs
  app.get("/api/logs", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 50;
      const logs = await storage.getRecentSyncLogs(limit);

      res.json(logs);
    } catch (error: any) {
      console.error('[API] Error fetching logs:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Get transactions
  app.get("/api/transactions", async (req, res) => {
    try {
      const logs = await storage.getRecentSyncLogs(100);

      res.json(
        logs.map(log => ({
          id: log.givebutterTxnId,
          date: log.syncedAt,
          donorName: log.donorName || 'Unknown',
          donorEmail: log.donorEmail,
          amount: parseFloat(log.amount || '0'),
          status: log.status === 'success' ? 'Synced' : log.status === 'error' ? 'Error' : log.status === 'duplicate' ? 'Duplicate' : 'Pending',
          etapestryRef: log.etapAccountRef,
          campaign: 'N/A',
          fund: 'N/A',
        }))
      );
    } catch (error: any) {
      console.error('[API] Error fetching transactions:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Refresh cache manually
  app.post("/api/cache/refresh", async (req, res) => {
    try {
      console.log('[API] Manual cache refresh triggered');
      await cacheService.initializeCache();
      res.json({ message: 'Cache refreshed successfully' });
    } catch (error: any) {
      console.error('[API] Error refreshing cache:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });
}

export { etapAPI, givebutterAPI, cacheService, syncService };

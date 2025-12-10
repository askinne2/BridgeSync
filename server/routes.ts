import type { Express } from "express";
import { ETapestryAPI } from './api/etapestry';
import { GivebutterAPI } from './api/givebutter';
import { CacheService } from './services/cacheService';
import { SyncService } from './services/syncService';
import { storage } from './storage';
import { sanitizeContact, sanitizeEmail, sanitizeName } from './utils/sanitize';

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

  // Sync a single transaction by ID
  app.post("/api/sync/transaction/:id", async (req, res) => {
    try {
      const transactionId = req.params.id;
      console.log(`[API] Syncing single transaction: ${transactionId}`);
      
      // Get the transaction from request body (already normalized from frontend)
      const { transaction } = req.body;
      
      if (!transaction) {
        return res.status(400).json({ error: 'Transaction data required' });
      }

      // Sync the transaction
      const result = await syncService.syncTransaction(transaction);

      res.json({
        success: result.success,
        transactionId,
        message: result.success ? 'Transaction synced successfully' : result.error,
        accountRef: result.accountRef,
        giftRef: result.giftRef,
        error: result.error,
      });
    } catch (error: any) {
      console.error('[API] Error syncing transaction:', error);
      res.status(500).json({ error: error.message || 'Internal server error' });
    }
  });

  // Dry run - preview what would be synced without actually syncing
  app.post("/api/sync/dry-run/:id", async (req, res) => {
    try {
      const transactionId = req.params.id;
      console.log(`[API] Dry run for transaction: ${transactionId}`);
      
      const { transaction } = req.body;
      
      if (!transaction) {
        return res.status(400).json({ error: 'Transaction data required' });
      }

      // Use SyncService's previewTransaction method for consistent logic
      const preview = await syncService.previewTransaction(transaction);
      res.json(preview);
    } catch (error: any) {
      console.error('[API] Error in dry run:', error);
      res.status(500).json({ error: error.message || 'Internal server error' });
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

  // ============= TEST PAGES API ENDPOINTS =============

  // Get Givebutter transactions for test page
  app.get("/api/givebutter/transactions", async (req, res) => {
    try {
      const days = parseInt(req.query.days as string) || 7;
      const limit = parseInt(req.query.limit as string) || 50;
      
      console.log(`[API] Fetching Givebutter transactions - days: ${days}, limit: ${limit}`);
      const sinceDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      const transactions = await givebutterAPI.getTransactions(sinceDate, limit);
      
      console.log(`[API] Received ${transactions.length} transactions from Givebutter`);
      if (transactions.length > 0) {
        console.log('[API] Sample transaction fields:', Object.keys(transactions[0]));
      }
      
      const { normalizeGivebutterTransaction, getFullName } = await import('./utils/givebutterNormalizer');
      
      const sanitizedTransactions = transactions.map((rawTxn: any) => {
        const txn = normalizeGivebutterTransaction(rawTxn);
        
        const contact = sanitizeContact({
          first_name: txn.contact.first_name,
          last_name: txn.contact.last_name,
          email: txn.contact.email,
          phone: txn.contact.phone,
          address: txn.contact.address ? {
            line1: txn.contact.address.line1,
            city: txn.contact.address.city,
            state: txn.contact.address.state,
            postal_code: txn.contact.address.postal_code,
          } : undefined,
        });
        
        return {
          id: txn.id,
          createdAt: txn.created_at,
          amount: parseFloat(txn.amount || '0'),
          recurring: txn.recurring,
          paymentMethod: txn.payment_method,
          campaign: txn.campaign?.name || 'N/A',
          campaignId: txn.campaign?.id || '',
          contact: {
            firstName: contact.firstName,
            lastName: contact.lastName,
            fullName: contact.fullName || 'Anonymous',
            email: contact.email,
            phone: contact.phone,
            address: contact.address,
            city: contact.city,
            state: contact.state,
            postalCode: contact.postalCode,
          },
          raw: rawTxn,
        };
      });
      
      res.json({
        count: sanitizedTransactions.length,
        dateRange: {
          from: sinceDate.toISOString(),
          to: new Date().toISOString(),
        },
        transactions: sanitizedTransactions,
      });
    } catch (error: any) {
      console.error('[API] Error fetching Givebutter transactions:', error);
      res.status(500).json({ error: error.message || 'Internal server error' });
    }
  });

  // Smart eTapestry account lookup for test page
  app.get("/api/etapestry/lookup", async (req, res) => {
    try {
      const { accountRef, email, firstName, lastName, fullName } = req.query as {
        accountRef?: string;
        email?: string;
        firstName?: string;
        lastName?: string;
        fullName?: string;
      };
      
      // Parse full name if provided
      let parsedFirstName = firstName;
      let parsedLastName = lastName;
      
      if (fullName && !firstName && !lastName) {
        const nameParts = fullName.trim().split(/\s+/);
        if (nameParts.length >= 2) {
          parsedFirstName = nameParts[0];
          parsedLastName = nameParts.slice(1).join(' ');
        } else if (nameParts.length === 1) {
          parsedLastName = nameParts[0];
        }
      }
      
      // Sanitize inputs
      const sanitizedCriteria = {
        accountRef: accountRef?.trim(),
        email: email ? sanitizeEmail(email) : undefined,
        firstName: parsedFirstName ? sanitizeName(parsedFirstName) : undefined,
        lastName: parsedLastName ? sanitizeName(parsedLastName) : undefined,
      };
      
      console.log('[API] eTapestry lookup with criteria:', sanitizedCriteria);
      
      const result = await etapAPI.smartAccountLookup(sanitizedCriteria);
      
      res.json({
        found: result.account !== null,
        matchType: result.matchType,
        confidence: result.confidence,
        account: result.account,
        potentialDuplicates: result.potentialDuplicates,
        searchCriteria: sanitizedCriteria,
        searchNote: result.searchNote,
      });
    } catch (error: any) {
      console.error('[API] Error in eTapestry lookup:', error);
      res.status(500).json({ error: error.message || 'Internal server error' });
    }
  });

  // Get eTapestry account by ref
  app.get("/api/etapestry/account/:ref", async (req, res) => {
    try {
      const { ref } = req.params;
      
      if (!ref) {
        return res.status(400).json({ error: 'Account ref is required' });
      }
      
      const account = await etapAPI.getAccountByRef(ref);
      
      if (!account) {
        return res.status(404).json({ error: 'Account not found' });
      }
      
      res.json(account);
    } catch (error: any) {
      console.error('[API] Error fetching eTapestry account:', error);
      res.status(500).json({ error: error.message || 'Internal server error' });
    }
  });

  // Get cached eTapestry metadata (funds, campaigns, UDFs)
  app.get("/api/etapestry/metadata", async (req, res) => {
    try {
      const cache = cacheService.getCache();
      
      res.json({
        funds: cache.funds.map(f => ({ ref: f.ref, name: f.name })),
        campaigns: cache.campaigns.map(c => ({ ref: c.ref, name: c.name })),
        udfs: cache.udfs.map(u => ({ ref: u.ref, name: u.name, dataType: u.dataType })),
        lastUpdated: cache.lastUpdated,
      });
    } catch (error: any) {
      console.error('[API] Error fetching eTapestry metadata:', error);
      res.status(500).json({ error: error.message || 'Internal server error' });
    }
  });

  // Field Mapping endpoints (database-persisted)
  const defaultMappings = [
    { sourceField: "first_name", targetField: "firstName", mappingType: "direct", category: "contact" },
    { sourceField: "last_name", targetField: "lastName", mappingType: "direct", category: "contact" },
    { sourceField: "email", targetField: "email", mappingType: "direct", category: "contact" },
    { sourceField: "phone", targetField: "phones", mappingType: "transform", category: "contact", transform: "formatPhone" },
    { sourceField: "amount", targetField: "amount", mappingType: "direct", category: "gift" },
    { sourceField: "campaign.name", targetField: "campaign", mappingType: "lookup", category: "udf", lookupTable: "campaigns" },
    { sourceField: "'Givebutter'", targetField: "Data Source (Account)", mappingType: "direct", category: "udf" },
  ];

  app.get("/api/field-mappings", async (req, res) => {
    try {
      let mappings = await storage.getAllFieldMappings();
      
      // If no mappings in DB, seed with defaults
      if (mappings.length === 0) {
        for (const m of defaultMappings) {
          await storage.createFieldMapping(m);
        }
        mappings = await storage.getAllFieldMappings();
      }
      
      // Transform to frontend format
      res.json(mappings.map(m => ({
        id: m.id.toString(),
        sourceField: m.sourceField,
        targetField: m.targetField,
        type: m.mappingType,
        category: m.category,
        transform: m.transform,
        lookupTable: m.lookupTable,
      })));
    } catch (error: any) {
      console.error('[API] Error fetching field mappings:', error);
      res.status(500).json({ error: error.message || 'Internal server error' });
    }
  });

  app.post("/api/field-mappings", async (req, res) => {
    try {
      const { sourceField, targetField, type, category, transform, lookupTable } = req.body;
      
      if (!sourceField || !targetField || !type || !category) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const mapping = await storage.createFieldMapping({
        sourceField,
        targetField,
        mappingType: type,
        category,
        transform: transform || null,
        lookupTable: lookupTable || null,
      });

      console.log(`[API] Created field mapping: ${sourceField} -> ${targetField}`);
      res.status(201).json({
        id: mapping.id.toString(),
        sourceField: mapping.sourceField,
        targetField: mapping.targetField,
        type: mapping.mappingType,
        category: mapping.category,
        transform: mapping.transform,
        lookupTable: mapping.lookupTable,
      });
    } catch (error: any) {
      console.error('[API] Error creating field mapping:', error);
      res.status(500).json({ error: error.message || 'Internal server error' });
    }
  });

  app.delete("/api/field-mappings/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid mapping ID" });
      }

      await storage.deleteFieldMapping(id);
      console.log(`[API] Deleted field mapping: ${id}`);
      res.json({ success: true });
    } catch (error: any) {
      console.error('[API] Error deleting field mapping:', error);
      res.status(500).json({ error: error.message || 'Internal server error' });
    }
  });
}

export { etapAPI, givebutterAPI, cacheService, syncService };

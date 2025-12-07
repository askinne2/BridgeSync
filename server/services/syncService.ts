import type { GivebutterTransaction } from '../api/givebutter';
import { ETapestryAPI } from '../api/etapestry';
import { CacheService } from './cacheService';
import { TransformService } from './transformService';
import { storage } from '../storage';
import type { InsertSyncLog } from '@shared/schema';

export class SyncService {
  private etapAPI: ETapestryAPI;
  private cacheService: CacheService;

  constructor(etapAPI: ETapestryAPI, cacheService: CacheService) {
    this.etapAPI = etapAPI;
    this.cacheService = cacheService;
  }

  /**
   * Sync a single Givebutter transaction to eTapestry
   */
  async syncTransaction(transaction: GivebutterTransaction): Promise<void> {
    console.log(`[SyncService] Starting sync for transaction: ${transaction.id}`);

    try {
      // Check if already synced
      const existing = await storage.getSyncLogByTxnId(transaction.id);
      if (existing) {
        console.log(`[SyncService] Transaction ${transaction.id} already synced. Skipping.`);
        return;
      }

      // Create pending log entry
      const logEntry: InsertSyncLog = {
        givebutterTxnId: transaction.id,
        donorEmail: transaction.contact?.email || null,
        donorName: `${transaction.contact?.first_name || ''} ${transaction.contact?.last_name || ''}`.trim() || null,
        amount: transaction.amount || null,
        status: 'pending',
        errorMessage: null,
        metadata: transaction as any,
        etapAccountRef: null,
        etapGiftId: null,
      };

      await storage.createSyncLog(logEntry);

      // Step 1: Search for existing account by email
      let accountRef: string | undefined;
      const donorEmail = transaction.contact?.email;

      if (donorEmail) {
        const existingAccounts = await this.etapAPI.searchAccountByEmail(donorEmail);
        
        if (existingAccounts.length > 0) {
          accountRef = existingAccounts[0].ref;
          console.log(`[SyncService] Found existing account: ${accountRef}`);
          
          // Mark as potential duplicate for manual review
          if (existingAccounts.length > 1) {
            console.warn(`[SyncService] Multiple accounts found for ${donorEmail}. Using first.`);
          }
        }
      }

      // Step 2: Create new account if not found
      if (!accountRef) {
        console.log(`[SyncService] Creating new account for ${donorEmail}`);
        const accountData = TransformService.transformToEtapAccount(
          transaction,
          this.cacheService.getUDFMap()
        );

        const newAccount = await this.etapAPI.createAccount(accountData);
        accountRef = newAccount.ref;
        console.log(`[SyncService] Created new account: ${accountRef}`);
      }

      if (!accountRef) {
        throw new Error('Failed to get account reference');
      }

      // Step 3: Create gift
      console.log(`[SyncService] Creating gift for account: ${accountRef}`);
      const giftData = TransformService.transformToEtapGift(
        transaction,
        accountRef,
        this.cacheService.getFundsMap(),
        this.cacheService.getCampaignsMap()
      );

      const gift = await this.etapAPI.createGift(giftData);
      console.log(`[SyncService] Created gift: ${gift.id}`);

      // Step 4: Update sync log with success
      await storage.createSyncLog({
        givebutterTxnId: transaction.id,
        etapAccountRef: accountRef,
        etapGiftId: gift.id?.toString() || null,
        donorEmail: transaction.contact?.email || null,
        donorName: `${transaction.contact?.first_name || ''} ${transaction.contact?.last_name || ''}`.trim() || null,
        amount: transaction.amount || null,
        status: 'success',
        errorMessage: null,
        metadata: transaction as any,
      });

      console.log(`[SyncService] ✅ Successfully synced transaction ${transaction.id}`);
    } catch (error: any) {
      console.error(`[SyncService] ❌ Error syncing transaction ${transaction.id}:`, error);

      // Log the error
      await storage.createSyncLog({
        givebutterTxnId: transaction.id,
        donorEmail: transaction.contact?.email || null,
        donorName: `${transaction.contact?.first_name || ''} ${transaction.contact?.last_name || ''}`.trim() || null,
        amount: transaction.amount || null,
        status: 'error',
        errorMessage: error.message || 'Unknown error',
        metadata: transaction as any,
        etapAccountRef: null,
        etapGiftId: null,
      });

      throw error;
    }
  }

  /**
   * Sync multiple transactions
   */
  async syncTransactions(transactions: GivebutterTransaction[]): Promise<{
    success: number;
    failed: number;
    skipped: number;
  }> {
    console.log(`[SyncService] Syncing ${transactions.length} transactions...`);

    let success = 0;
    let failed = 0;
    let skipped = 0;

    for (const transaction of transactions) {
      try {
        const existing = await storage.getSyncLogByTxnId(transaction.id);
        if (existing) {
          skipped++;
          continue;
        }

        await this.syncTransaction(transaction);
        success++;
      } catch (error) {
        failed++;
        console.error(`[SyncService] Failed to sync transaction ${transaction.id}`);
      }
    }

    console.log(`[SyncService] Sync complete. Success: ${success}, Failed: ${failed}, Skipped: ${skipped}`);
    return { success, failed, skipped };
  }
}

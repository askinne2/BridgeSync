import { ETapestryAPI } from '../api/etapestry';
import { CacheService } from './cacheService';
import { TransformService } from './transformService';
import { storage } from '../storage';
import type { InsertSyncLog } from '@shared/schema';
import { normalizeGivebutterTransaction, getFullName, type NormalizedGivebutterTransaction } from '../utils/givebutterNormalizer';

export interface SyncResult {
  success: boolean;
  transactionId: string;
  accountRef?: string;
  giftRef?: string;
  error?: string;
}

export class SyncService {
  private etapAPI: ETapestryAPI;
  private cacheService: CacheService;

  constructor(etapAPI: ETapestryAPI, cacheService: CacheService) {
    this.etapAPI = etapAPI;
    this.cacheService = cacheService;
  }

  /**
   * Sync a single Givebutter transaction to eTapestry
   * Accepts raw transaction data from webhook or API and normalizes it
   */
  async syncTransaction(rawTransaction: any): Promise<SyncResult> {
    const transaction = normalizeGivebutterTransaction(rawTransaction);
    console.log(`[SyncService] Starting sync for transaction: ${transaction.id}`);

    try {
      // Check if already synced
      const existing = await storage.getSyncLogByTxnId(transaction.id);
      if (existing) {
        console.log(`[SyncService] Transaction ${transaction.id} already synced. Skipping.`);
        return {
          success: existing.status === 'success',
          transactionId: transaction.id,
          accountRef: existing.etapAccountRef || undefined,
          giftRef: existing.etapGiftId || undefined,
          error: existing.status === 'success' ? undefined : 'Transaction already synced',
        };
      }

      const donorName = getFullName(transaction);
      const donorEmail = transaction.contact.email;

      // Create pending log entry
      const logEntry: InsertSyncLog = {
        givebutterTxnId: transaction.id,
        donorEmail: donorEmail || null,
        donorName: donorName || null,
        amount: transaction.amount || null,
        status: 'pending',
        errorMessage: null,
        metadata: transaction.raw as any,
        etapAccountRef: null,
        etapGiftId: null,
      };

      await storage.createSyncLog(logEntry);

      // Step 1: Search for existing account by email
      let accountRef: string | undefined;

      if (donorEmail) {
        const existingAccount = await this.etapAPI.searchAccountByEmail(donorEmail);
        
        if (existingAccount) {
          accountRef = existingAccount.ref;
          console.log(`[SyncService] Found existing account: ${accountRef}`);
        }
      }

      // Step 2: Create new account if not found
      if (!accountRef) {
        console.log(`[SyncService] Creating new account for ${donorEmail || donorName}`);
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
      const giftId = gift.id?.toString() || null;
      await storage.createSyncLog({
        givebutterTxnId: transaction.id,
        etapAccountRef: accountRef,
        etapGiftId: giftId,
        donorEmail: donorEmail || null,
        donorName: donorName || null,
        amount: transaction.amount || null,
        status: 'success',
        errorMessage: null,
        metadata: transaction.raw as any,
      });

      console.log(`[SyncService] ✅ Successfully synced transaction ${transaction.id}`);
      
      return {
        success: true,
        transactionId: transaction.id,
        accountRef,
        giftRef: giftId || undefined,
      };
    } catch (error: any) {
      console.error(`[SyncService] ❌ Error syncing transaction ${transaction.id}:`, error);

      const donorName = getFullName(transaction);

      // Log the error
      await storage.createSyncLog({
        givebutterTxnId: transaction.id,
        donorEmail: transaction.contact.email || null,
        donorName: donorName || null,
        amount: transaction.amount || null,
        status: 'error',
        errorMessage: error.message || 'Unknown error',
        metadata: transaction.raw as any,
        etapAccountRef: null,
        etapGiftId: null,
      });

      return {
        success: false,
        transactionId: transaction.id,
        error: error.message || 'Unknown error',
      };
    }
  }

  /**
   * Sync multiple transactions (accepts raw transaction data)
   */
  async syncTransactions(rawTransactions: any[]): Promise<{
    success: number;
    failed: number;
    skipped: number;
  }> {
    console.log(`[SyncService] Syncing ${rawTransactions.length} transactions...`);

    let success = 0;
    let failed = 0;
    let skipped = 0;

    for (const rawTxn of rawTransactions) {
      try {
        const txnId = rawTxn.id || rawTxn.number;
        const existing = await storage.getSyncLogByTxnId(txnId);
        if (existing) {
          skipped++;
          continue;
        }

        await this.syncTransaction(rawTxn);
        success++;
      } catch (error) {
        failed++;
        console.error(`[SyncService] Failed to sync transaction ${rawTxn.id || rawTxn.number}`);
      }
    }

    console.log(`[SyncService] Sync complete. Success: ${success}, Failed: ${failed}, Skipped: ${skipped}`);
    return { success, failed, skipped };
  }
}

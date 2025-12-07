import { ETapestryAPI } from '../api/etapestry';
import { storage } from '../storage';

export class CacheService {
  private etapAPI: ETapestryAPI;
  private fundsMap: Record<string, number> = {};
  private campaignsMap: Record<string, number> = {};
  private udfMap: Record<string, string> = {};
  private lastCacheUpdate: Date | null = null;

  constructor(etapAPI: ETapestryAPI) {
    this.etapAPI = etapAPI;
  }

  /**
   * Initialize cache on startup
   */
  async initializeCache(): Promise<void> {
    console.log('[CacheService] Initializing eTapestry cache...');
    
    await Promise.all([
      this.refreshFundsCache(),
      this.refreshCampaignsCache(),
      this.refreshUDFCache(),
    ]);

    this.lastCacheUpdate = new Date();
    console.log('[CacheService] Cache initialized successfully');
  }

  /**
   * Refresh funds cache
   */
  private async refreshFundsCache(): Promise<void> {
    try {
      const funds = await this.etapAPI.getFunds();
      console.log(`[CacheService] Fetched ${funds.length} funds from eTapestry`);

      // Clear existing cache
      await storage.clearCacheByType('funds');

      // Store in database and memory
      for (const fund of funds) {
        this.fundsMap[fund.name] = fund.id;
        await storage.setCacheValue({
          cacheType: 'funds',
          cacheKey: fund.name,
          cacheValue: fund.id.toString(),
          metadata: fund,
        });
      }

      console.log('[CacheService] Funds cache refreshed:', Object.keys(this.fundsMap));
    } catch (error) {
      console.error('[CacheService] Error refreshing funds cache:', error);
    }
  }

  /**
   * Refresh campaigns cache
   */
  private async refreshCampaignsCache(): Promise<void> {
    try {
      const campaigns = await this.etapAPI.getCampaigns();
      console.log(`[CacheService] Fetched ${campaigns.length} campaigns from eTapestry`);

      // Clear existing cache
      await storage.clearCacheByType('campaigns');

      // Store in database and memory
      for (const campaign of campaigns) {
        this.campaignsMap[campaign.name] = campaign.id;
        await storage.setCacheValue({
          cacheType: 'campaigns',
          cacheKey: campaign.name,
          cacheValue: campaign.id.toString(),
          metadata: campaign,
        });
      }

      console.log('[CacheService] Campaigns cache refreshed:', Object.keys(this.campaignsMap));
    } catch (error) {
      console.error('[CacheService] Error refreshing campaigns cache:', error);
    }
  }

  /**
   * Refresh UDFs (User Defined Fields) cache
   */
  private async refreshUDFCache(): Promise<void> {
    try {
      const udfs = await this.etapAPI.getDefinedFields();
      console.log(`[CacheService] Fetched ${udfs.length} UDFs from eTapestry`);

      // Clear existing cache
      await storage.clearCacheByType('udfs');

      // Store in database and memory
      for (const udf of udfs) {
        this.udfMap[udf.name] = udf.id;
        await storage.setCacheValue({
          cacheType: 'udfs',
          cacheKey: udf.name,
          cacheValue: udf.id,
          metadata: udf,
        });
      }

      console.log('[CacheService] UDFs cache refreshed:', Object.keys(this.udfMap));
    } catch (error) {
      console.error('[CacheService] Error refreshing UDFs cache:', error);
    }
  }

  /**
   * Load cache from database (on restart)
   */
  async loadCacheFromDatabase(): Promise<void> {
    console.log('[CacheService] Loading cache from database...');

    try {
      const [funds, campaigns, udfs] = await Promise.all([
        storage.getAllCacheByType('funds'),
        storage.getAllCacheByType('campaigns'),
        storage.getAllCacheByType('udfs'),
      ]);

      // Load into memory maps
      funds.forEach(f => {
        this.fundsMap[f.cacheKey] = parseInt(f.cacheValue);
      });

      campaigns.forEach(c => {
        this.campaignsMap[c.cacheKey] = parseInt(c.cacheValue);
      });

      udfs.forEach(u => {
        this.udfMap[u.cacheKey] = u.cacheValue;
      });

      console.log('[CacheService] Cache loaded from database');
    } catch (error) {
      console.error('[CacheService] Error loading cache from database:', error);
      // If loading fails, initialize fresh cache
      await this.initializeCache();
    }
  }

  /**
   * Check if cache needs refresh (every 24 hours)
   */
  shouldRefreshCache(): boolean {
    if (!this.lastCacheUpdate) return true;
    
    const hoursSinceUpdate = (Date.now() - this.lastCacheUpdate.getTime()) / (1000 * 60 * 60);
    return hoursSinceUpdate >= 24;
  }

  /**
   * Get funds map
   */
  getFundsMap(): Record<string, number> {
    return this.fundsMap;
  }

  /**
   * Get campaigns map
   */
  getCampaignsMap(): Record<string, number> {
    return this.campaignsMap;
  }

  /**
   * Get UDF map
   */
  getUDFMap(): Record<string, string> {
    return this.udfMap;
  }
}

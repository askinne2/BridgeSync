import axios, { AxiosInstance, AxiosError } from 'axios';

const ETAP_BASE_URL = 'https://api.etapestry.com/v1';

export interface EtapAccount {
  id?: string;
  ref?: string;
  accountType: number;
  name: {
    first: string;
    last: string;
  };
  sortName: string;
  email?: string;
  phones?: Array<{
    type: number;
    number: string;
  }>;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
  };
  accountDefinedValues?: Array<{
    fieldId: string;
    value: string;
    dataType: string;
  }>;
}

export interface EtapGift {
  accountRef: string;
  date: string;
  amount: number;
  fund?: number;
  campaign?: number;
  giftType: number;
  note?: string;
}

export interface EtapFund {
  id: number;
  name: string;
}

export interface EtapCampaign {
  id: number;
  name: string;
}

export interface EtapDefinedField {
  id: string;
  name: string;
  dataType: string;
}

export class ETapestryAPI {
  private client: AxiosInstance;
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    this.client = axios.create({
      baseURL: ETAP_BASE_URL,
      headers: {
        'x-api-key': apiKey,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });
  }

  /**
   * Search for accounts by email (duplicate detection)
   */
  async searchAccountByEmail(email: string): Promise<EtapAccount[]> {
    try {
      const response = await this.client.get('/accounts', {
        params: { email },
      });
      return response.data.data || [];
    } catch (error) {
      this.handleError(error, 'searchAccountByEmail');
      return [];
    }
  }

  /**
   * Create a new account in eTapestry
   */
  async createAccount(accountData: EtapAccount): Promise<EtapAccount> {
    try {
      const response = await this.client.post('/accounts', accountData);
      return response.data;
    } catch (error) {
      this.handleError(error, 'createAccount');
      throw error;
    }
  }

  /**
   * Update an existing account
   */
  async updateAccount(id: string, accountData: Partial<EtapAccount>): Promise<EtapAccount> {
    try {
      const response = await this.client.patch(`/accounts/${id}`, accountData);
      return response.data;
    } catch (error) {
      this.handleError(error, 'updateAccount');
      throw error;
    }
  }

  /**
   * Create a gift/donation record
   */
  async createGift(giftData: EtapGift): Promise<any> {
    try {
      const response = await this.client.post('/gifts', giftData);
      return response.data;
    } catch (error) {
      this.handleError(error, 'createGift');
      throw error;
    }
  }

  /**
   * Get all funds (for caching)
   */
  async getFunds(): Promise<EtapFund[]> {
    try {
      const response = await this.client.get('/funds');
      return response.data.data || [];
    } catch (error) {
      this.handleError(error, 'getFunds');
      return [];
    }
  }

  /**
   * Get all campaigns (for caching)
   */
  async getCampaigns(): Promise<EtapCampaign[]> {
    try {
      const response = await this.client.get('/campaigns');
      return response.data.data || [];
    } catch (error) {
      this.handleError(error, 'getCampaigns');
      return [];
    }
  }

  /**
   * Get all user-defined fields (UDFs) for caching
   */
  async getDefinedFields(): Promise<EtapDefinedField[]> {
    try {
      const response = await this.client.get('/definedFields');
      return response.data.data || [];
    } catch (error) {
      this.handleError(error, 'getDefinedFields');
      return [];
    }
  }

  private handleError(error: any, method: string): void {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;
      console.error(`[eTapestry API Error - ${method}]`, {
        status: axiosError.response?.status,
        statusText: axiosError.response?.statusText,
        data: axiosError.response?.data,
        message: axiosError.message,
      });
    } else {
      console.error(`[eTapestry API Error - ${method}]`, error);
    }
  }
}

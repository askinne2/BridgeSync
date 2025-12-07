import axios, { AxiosInstance, AxiosError } from 'axios';

const GB_BASE_URL = 'https://api.givebutter.com/v1';

export interface GivebutterTransaction {
  id: string;
  created_at: string;
  amount: string;
  recurring?: boolean;
  payment_method?: string;
  campaign?: {
    id: string;
    name: string;
  };
  contact?: {
    first_name: string;
    last_name: string;
    email: string;
    phone?: string;
    address?: {
      line1?: string;
      city?: string;
      state?: string;
      postal_code?: string;
      country?: string;
    };
  };
}

export class GivebutterAPI {
  private client: AxiosInstance;
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
    this.client = axios.create({
      baseURL: GB_BASE_URL,
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: 30000,
    });
  }

  /**
   * Get transactions created after a specific date
   */
  async getTransactions(createdAfter?: Date, limit: number = 100): Promise<GivebutterTransaction[]> {
    try {
      const params: any = { limit };
      if (createdAfter) {
        params.created_after = createdAfter.toISOString();
      }

      const response = await this.client.get('/transactions', { params });
      return response.data.data || [];
    } catch (error) {
      this.handleError(error, 'getTransactions');
      return [];
    }
  }

  /**
   * Get a single transaction by ID
   */
  async getTransaction(id: string): Promise<GivebutterTransaction | null> {
    try {
      const response = await this.client.get(`/transactions/${id}`);
      return response.data;
    } catch (error) {
      this.handleError(error, 'getTransaction');
      return null;
    }
  }

  /**
   * Validate webhook signature (HMAC)
   */
  static validateWebhookSignature(payload: string, signature: string, secret: string): boolean {
    const crypto = require('crypto');
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex');
    
    return crypto.timingSafeEqual(
      Buffer.from(signature),
      Buffer.from(expectedSignature)
    );
  }

  private handleError(error: any, method: string): void {
    if (axios.isAxiosError(error)) {
      const axiosError = error as AxiosError;
      console.error(`[Givebutter API Error - ${method}]`, {
        status: axiosError.response?.status,
        statusText: axiosError.response?.statusText,
        data: axiosError.response?.data,
        message: axiosError.message,
      });
    } else {
      console.error(`[Givebutter API Error - ${method}]`, error);
    }
  }
}

import * as soap from 'soap';

const ETAP_WSDL_URL = 'https://sna.etapestry.com/v3messaging/service?WSDL';

export interface EtapAccount {
  id?: number;
  ref?: string;
  accountType?: number;
  name?: string;
  firstName?: string;
  lastName?: string;
  sortName?: string;
  email?: string;
  phones?: Array<{
    type: string;
    number: string;
  }>;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  personaType?: string;
  accountDefinedValues?: Array<{
    fieldName: string;
    value: string;
    dataType?: string;
  }>;
}

export interface EtapGift {
  accountRef: string;
  date: string;
  amount: number;
  fund?: string;
  campaign?: string;
  approach?: string;
  giftType?: number;
  note?: string;
  definedValues?: Array<{
    fieldName: string;
    value: string;
  }>;
}

export interface EtapFund {
  ref: string;
  name: string;
  status?: number;
}

export interface EtapCampaign {
  ref: string;
  name: string;
  status?: number;
}

export interface EtapDefinedField {
  ref: string;
  name: string;
  dataType: string;
  category?: string;
}

export class ETapestryAPI {
  private client: soap.Client | null = null;
  private apiKey: string;
  private databaseId: string;
  private isLoggedIn: boolean = false;
  private loginPromise: Promise<void> | null = null;

  constructor(apiKey: string, databaseId?: string) {
    this.apiKey = apiKey;
    this.databaseId = databaseId || process.env.ETAPESTRY_DATABASE_ID || '';
  }

  private async ensureClient(): Promise<soap.Client> {
    if (!this.client) {
      console.log('[eTapestry] Creating SOAP client...');
      this.client = await soap.createClientAsync(ETAP_WSDL_URL, {
        wsdl_options: {
          timeout: 60000,
        },
      });
      this.client.setEndpoint(ETAP_WSDL_URL.replace('?WSDL', ''));
      console.log('[eTapestry] SOAP client created successfully');
    }
    return this.client;
  }

  private async ensureSession(): Promise<void> {
    if (this.isLoggedIn) {
      return;
    }

    if (this.loginPromise) {
      return this.loginPromise;
    }

    this.loginPromise = this.performLogin();
    try {
      await this.loginPromise;
    } finally {
      this.loginPromise = null;
    }
  }

  private async performLogin(): Promise<void> {
    if (!this.apiKey || !this.databaseId) {
      throw new Error('eTapestry API Key and Database ID are required');
    }

    let client = await this.ensureClient();

    console.log('[eTapestry] Logging in with API key...');
    console.log('[eTapestry] Database ID:', this.databaseId);
    
    const maxRetries = 3;
    let lastError: any;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        if (attempt === 1) {
          console.log('[eTapestry] Available methods:', Object.keys(client).filter(k => k.endsWith('Async')).slice(0, 10), '...');
        }
        
        console.log(`[eTapestry] Login attempt ${attempt}/${maxRetries}...`);
        
        const loginResult = await client.apiKeyLoginAsync({
          databaseId: this.databaseId,
          apiKey: this.apiKey,
        });

        console.log('[eTapestry] Login result:', JSON.stringify(loginResult, null, 2));

        const newEndpoint = loginResult[0];
        
        if (newEndpoint && newEndpoint !== '') {
          console.log('[eTapestry] Redirecting to new endpoint:', newEndpoint);
          this.client = await soap.createClientAsync(newEndpoint, {
            wsdl_options: { timeout: 60000 },
          });
          client = this.client;
          
          await client.apiKeyLoginAsync({
            databaseId: this.databaseId,
            apiKey: this.apiKey,
          });
        }

        console.log('[eTapestry] Login successful');
        this.isLoggedIn = true;
        return;
      } catch (error: any) {
        lastError = error;
        const errorDetails = this.extractSoapError(error);
        console.error(`[eTapestry] Login attempt ${attempt} failed:`, errorDetails);
        
        if (attempt < maxRetries) {
          const delay = attempt * 2000;
          console.log(`[eTapestry] Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    const errorDetails = this.extractSoapError(lastError);
    console.error('[eTapestry] All login attempts failed. Error:', errorDetails);
    throw new Error(`eTapestry login failed after ${maxRetries} attempts: ${errorDetails}`);
  }

  private extractSoapError(error: any): string {
    if (error.root?.Envelope?.Body?.Fault) {
      const fault = error.root.Envelope.Body.Fault;
      return fault.faultstring || fault.faultcode || 'Unknown SOAP fault';
    }
    if (error.body) {
      try {
        const parsed = JSON.parse(error.body);
        return parsed.faultstring || parsed.message || JSON.stringify(parsed);
      } catch {
        return error.body;
      }
    }
    if (error.message) {
      return error.message;
    }
    if (typeof error === 'object') {
      return JSON.stringify(error, null, 2);
    }
    return String(error);
  }

  async searchAccountByEmail(email: string): Promise<EtapAccount[]> {
    try {
      await this.ensureSession();
      const client = await this.ensureClient();

      const result = await client.duplicateAccountSearchAsync({
        searchCriteria: {
          email: email,
        },
      });

      const accounts = result[0]?.account || result[0] || [];
      return Array.isArray(accounts) ? accounts : accounts ? [accounts] : [];
    } catch (error) {
      console.error('[eTapestry API Error - searchAccountByEmail]', this.extractSoapError(error));
      return [];
    }
  }

  async createAccount(accountData: EtapAccount): Promise<EtapAccount> {
    try {
      await this.ensureSession();
      const client = await this.ensureClient();

      const soapAccount = {
        accountType: accountData.accountType || 1,
        name: accountData.name || `${accountData.lastName}, ${accountData.firstName}`,
        firstName: accountData.firstName,
        lastName: accountData.lastName,
        sortName: accountData.sortName || `${accountData.lastName}, ${accountData.firstName}`,
        email: accountData.email,
        personaType: accountData.personaType || 'Personal',
        address: accountData.address,
        city: accountData.city,
        state: accountData.state,
        postalCode: accountData.postalCode,
        country: accountData.country || 'US',
        phones: accountData.phones?.map(p => ({
          type: p.type,
          number: p.number,
        })),
        accountDefinedValues: accountData.accountDefinedValues?.map(dv => ({
          fieldName: dv.fieldName,
          value: dv.value,
        })),
      };

      const result = await client.addAccountAsync({ account: soapAccount });
      const createdAccount = result[0];
      
      console.log('[eTapestry] Account created:', createdAccount?.ref);
      return {
        ref: createdAccount?.ref,
        id: createdAccount?.id,
        ...accountData,
      };
    } catch (error) {
      console.error('[eTapestry API Error - createAccount]', this.extractSoapError(error));
      throw error;
    }
  }

  async updateAccount(ref: string, accountData: Partial<EtapAccount>): Promise<EtapAccount> {
    try {
      await this.ensureSession();
      const client = await this.ensureClient();

      const existingResult = await client.getAccountAsync({ ref });
      const existingAccount = existingResult[0];

      const updatedAccount = {
        ...existingAccount,
        ...accountData,
        ref,
      };

      const result = await client.updateAccountAsync({ account: updatedAccount });
      console.log('[eTapestry] Account updated:', ref);
      return result[0];
    } catch (error) {
      console.error('[eTapestry API Error - updateAccount]', this.extractSoapError(error));
      throw error;
    }
  }

  async createGift(giftData: EtapGift): Promise<any> {
    try {
      await this.ensureSession();
      const client = await this.ensureClient();

      const soapGift = {
        accountRef: giftData.accountRef,
        date: giftData.date,
        amount: giftData.amount,
        fund: giftData.fund,
        campaign: giftData.campaign,
        approach: giftData.approach,
        note: giftData.note,
        definedValues: giftData.definedValues?.map(dv => ({
          fieldName: dv.fieldName,
          value: dv.value,
        })),
      };

      const result = await client.addGiftAsync({ gift: soapGift });
      console.log('[eTapestry] Gift created for account:', giftData.accountRef);
      return result[0];
    } catch (error) {
      console.error('[eTapestry API Error - createGift]', this.extractSoapError(error));
      throw error;
    }
  }

  async getFunds(): Promise<EtapFund[]> {
    try {
      await this.ensureSession();
      const client = await this.ensureClient();

      const result = await client.getDefinedValuesAsync({
        definedValueType: 'Fund',
        start: 0,
        count: 1000,
      });

      const funds = result[0]?.definedValue || result[0] || [];
      return (Array.isArray(funds) ? funds : funds ? [funds] : []).map((f: any) => ({
        ref: f.ref || f.name,
        name: f.name || f.value,
        status: f.status,
      }));
    } catch (error) {
      console.error('[eTapestry API Error - getFunds]', this.extractSoapError(error));
      return [];
    }
  }

  async getCampaigns(): Promise<EtapCampaign[]> {
    try {
      await this.ensureSession();
      const client = await this.ensureClient();

      const result = await client.getDefinedValuesAsync({
        definedValueType: 'Campaign',
        start: 0,
        count: 1000,
      });

      const campaigns = result[0]?.definedValue || result[0] || [];
      return (Array.isArray(campaigns) ? campaigns : campaigns ? [campaigns] : []).map((c: any) => ({
        ref: c.ref || c.name,
        name: c.name || c.value,
        status: c.status,
      }));
    } catch (error) {
      console.error('[eTapestry API Error - getCampaigns]', this.extractSoapError(error));
      return [];
    }
  }

  async getDefinedFields(): Promise<EtapDefinedField[]> {
    try {
      await this.ensureSession();
      const client = await this.ensureClient();

      const result = await client.getDefinedFieldsAsync({
        start: 0,
        count: 1000,
      });

      const fields = result[0]?.definedField || result[0] || [];
      return (Array.isArray(fields) ? fields : fields ? [fields] : []).map((f: any) => ({
        ref: f.ref || f.name,
        name: f.name,
        dataType: f.dataType || 'Text',
        category: f.category,
      }));
    } catch (error) {
      console.error('[eTapestry API Error - getDefinedFields]', this.extractSoapError(error));
      return [];
    }
  }

  async getApproaches(): Promise<Array<{ ref: string; name: string }>> {
    try {
      await this.ensureSession();
      const client = await this.ensureClient();

      const result = await client.getDefinedValuesAsync({
        definedValueType: 'Approach',
        start: 0,
        count: 1000,
      });

      const approaches = result[0]?.definedValue || result[0] || [];
      return (Array.isArray(approaches) ? approaches : approaches ? [approaches] : []).map((a: any) => ({
        ref: a.ref || a.name,
        name: a.name || a.value,
      }));
    } catch (error) {
      console.error('[eTapestry API Error - getApproaches]', this.extractSoapError(error));
      return [];
    }
  }

  async logout(): Promise<void> {
    if (!this.isLoggedIn || !this.client) {
      return;
    }

    try {
      await this.client.logoutAsync({});
      console.log('[eTapestry] Logged out successfully');
    } catch (error) {
      console.error('[eTapestry] Logout error:', this.extractSoapError(error));
    } finally {
      this.isLoggedIn = false;
    }
  }

  isAuthenticated(): boolean {
    return this.isLoggedIn;
  }
}

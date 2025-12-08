import * as soap from 'soap';
import axios from 'axios';
import * as https from 'https';

const ETAP_WSDL_URL = 'https://sna.etapestry.com/v3messaging/service?WSDL';
const ETAP_SERVICE_URL = 'https://sna.etapestry.com/v3messaging/service';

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
  private sessionCookie: string | null = null;
  private serviceUrl: string = ETAP_SERVICE_URL;

  constructor(apiKey: string, databaseId?: string) {
    this.apiKey = apiKey;
    this.databaseId = databaseId || process.env.ETAPESTRY_DATABASE_ID || '';
  }

  private buildSoapEnvelope(method: string, params: Record<string, any> = {}): string {
    let paramsXml = '';
    for (const [name, value] of Object.entries(params)) {
      if (value !== undefined && value !== null) {
        paramsXml += this.valueToXml(name, value);
      }
    }

    return `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope 
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" 
  xmlns:xsd="http://www.w3.org/2001/XMLSchema" 
  xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" 
  xmlns:ser="etapestryAPI/service"
  xmlns:ns1="http://java.sun.com/jax-rpc-ri/internal">
  <soapenv:Header/>
  <soapenv:Body>
    <ser:${method} soapenv:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/">
${paramsXml}
    </ser:${method}>
  </soapenv:Body>
</soapenv:Envelope>`;
  }

  private valueToXml(name: string, value: any, typeName?: string): string {
    if (typeof value === 'boolean') {
      return `<${name} xsi:type="xsd:boolean">${value}</${name}>`;
    } else if (typeof value === 'number') {
      return `<${name} xsi:type="xsd:int">${value}</${name}>`;
    } else if (typeof value === 'object' && value !== null) {
      const actualType = typeName || name.replace(/_\d+$/, '');
      return `<${name} xsi:type="ser:${actualType}">${this.objectToXml(value)}</${name}>`;
    } else {
      return `<${name} xsi:type="xsd:string">${this.escapeXml(String(value))}</${name}>`;
    }
  }

  private objectToXml(obj: Record<string, any>): string {
    let xml = '';
    for (const [key, value] of Object.entries(obj)) {
      if (value !== undefined && value !== null) {
        if (typeof value === 'boolean') {
          xml += `<${key} xsi:type="xsd:boolean">${value}</${key}>`;
        } else if (typeof value === 'number') {
          xml += `<${key} xsi:type="xsd:int">${value}</${key}>`;
        } else if (typeof value === 'object') {
          xml += `<${key}>${this.objectToXml(value)}</${key}>`;
        } else {
          xml += `<${key} xsi:type="xsd:string">${this.escapeXml(String(value))}</${key}>`;
        }
      }
    }
    return xml;
  }

  private escapeXml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  private async sendSoapRequest(method: string, params: Record<string, any> = {}): Promise<any> {
    const envelope = this.buildSoapEnvelope(method, params);
    // Debug logging for SOAP requests
    console.log('[eTapestry] SOAP Request:', envelope);
    
    const headers: Record<string, string> = {
      'Content-Type': 'text/xml; charset=utf-8',
      'SOAPAction': method,
    };

    if (this.sessionCookie) {
      headers['Cookie'] = this.sessionCookie;
    }

    try {
      const response = await axios.post(this.serviceUrl, envelope, {
        headers,
        timeout: 60000,
        httpsAgent: new https.Agent({ rejectUnauthorized: true }),
        maxRedirects: 5,
      });

      const setCookie = response.headers['set-cookie'];
      if (setCookie) {
        this.sessionCookie = setCookie.map(c => c.split(';')[0]).join('; ');
      }

      return this.parseSoapResponse(response.data, method);
    } catch (error: any) {
      if (error.response?.data) {
        const faultMessage = this.extractFaultFromXml(error.response.data);
        throw new Error(faultMessage || error.message);
      }
      throw error;
    }
  }

  private parseSoapResponse(xml: string, method: string): any {
    return xml;
  }

  private extractStringResult(xml: string): string {
    const resultMatch = xml.match(/<result[^>]*>([^<]*)<\/result>/i);
    return resultMatch ? resultMatch[1] : '';
  }

  private extractFaultFromXml(xml: string): string | null {
    const faultMatch = xml.match(/<faultstring[^>]*>([^<]+)<\/faultstring>/i);
    return faultMatch ? faultMatch[1] : null;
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

    console.log('[eTapestry] Logging in to database:', this.databaseId);
    
    const maxRetries = 3;
    let lastError: any;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        const result = await this.sendSoapRequest('apiKeyLogin', {
          String_1: this.databaseId,
          String_2: this.apiKey,
        });

        const newEndpoint = this.extractStringResult(result);

        if (newEndpoint && newEndpoint.trim() !== '') {
          this.serviceUrl = newEndpoint.replace('?WSDL', '');
          this.sessionCookie = null;
          
          await this.sendSoapRequest('apiKeyLogin', {
            String_1: this.databaseId,
            String_2: this.apiKey,
          });
        }

        console.log('[eTapestry] Login successful');
        this.isLoggedIn = true;
        return;
      } catch (error: any) {
        lastError = error;
        console.error(`[eTapestry] Login attempt ${attempt} failed:`, error.message);
        
        if (attempt < maxRetries) {
          const delay = attempt * 2000;
          console.log(`[eTapestry] Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    console.error('[eTapestry] All login attempts failed');
    throw new Error(`eTapestry login failed after ${maxRetries} attempts: ${lastError?.message || 'Unknown error'}`);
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

  private parseAccountFromXml(xml: string, accountId?: string): EtapAccount | null {
    let accountXml = xml;
    
    if (accountId) {
      const idPattern = new RegExp(`<[^>]*Account[^>]*id="${accountId}"[^>]*>([\\s\\S]*?)<\\/[^>]*Account>`, 'i');
      const match = xml.match(idPattern);
      if (match) {
        accountXml = match[0];
      }
    }
    
    const extractField = (fieldName: string): string => {
      const pattern = new RegExp(`<(?:ns\\d+:)?${fieldName}[^>]*>([^<]*)</(?:ns\\d+:)?${fieldName}>`, 'i');
      const match = accountXml.match(pattern);
      return match ? match[1] : '';
    };
    
    const extractInt = (fieldName: string): number | undefined => {
      const val = extractField(fieldName);
      return val ? parseInt(val, 10) : undefined;
    };
    
    const ref = extractField('ref');
    if (!ref) return null;
    
    return {
      ref,
      id: extractInt('id'),
      accountType: extractInt('accountType'),
      name: extractField('name'),
      firstName: extractField('firstName'),
      lastName: extractField('lastName'),
      sortName: extractField('sortName'),
      email: extractField('email'),
      address: extractField('address'),
      city: extractField('city'),
      state: extractField('state'),
      postalCode: extractField('postalCode'),
      country: extractField('country'),
      personaType: extractField('personaType'),
    };
  }

  private parseAccountsFromDuplicateSearch(xml: string): EtapAccount[] {
    const accounts: EtapAccount[] = [];
    
    const hrefMatches = Array.from(xml.matchAll(/<account[^>]*href="#([^"]+)"[^>]*\/>/gi));
    const hrefIds: string[] = [];
    for (const match of hrefMatches) {
      hrefIds.push(match[1]);
    }
    
    const accountBlocks = Array.from(xml.matchAll(/<ns\d*:?Account[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/ns\d*:?Account>/gi));
    const accountById: Map<string, string> = new Map();
    for (const match of accountBlocks) {
      accountById.set(match[1], match[0]);
    }
    
    for (const hrefId of hrefIds) {
      const accountBlock = accountById.get(hrefId);
      if (accountBlock) {
        const account = this.parseAccountFromXml(accountBlock);
        if (account) {
          accounts.push(account);
        }
      }
    }
    
    if (accounts.length === 0) {
      const inlineAccounts = Array.from(xml.matchAll(/<account[^>]*>([\s\S]*?)<\/account>/gi));
      for (const match of inlineAccounts) {
        const account = this.parseAccountFromXml(match[0]);
        if (account) {
          accounts.push(account);
        }
      }
    }
    
    return accounts;
  }

  async searchAccountByEmail(email: string): Promise<EtapAccount | null> {
    try {
      await this.ensureSession();
      console.log('[eTapestry] Searching by email using getDuplicateAccount:', email);

      const envelope = this.buildDuplicateAccountSearchEnvelope({
        email: email,
        allowEmailOnlyMatch: true,
      });
      console.log('[eTapestry] Email search SOAP envelope:', envelope);
      
      const headers: Record<string, string> = {
        'Content-Type': 'text/xml; charset=utf-8',
        'SOAPAction': 'getDuplicateAccount',
      };
      if (this.sessionCookie) {
        headers['Cookie'] = this.sessionCookie;
      }

      const response = await axios.post(this.serviceUrl, envelope, {
        headers,
        timeout: 60000,
        httpsAgent: new https.Agent({ rejectUnauthorized: true }),
      });

      console.log('[eTapestry] getDuplicateAccount (email) raw response (first 500 chars):', response.data.substring(0, 500));
      const account = this.parseAccountFromXml(response.data);
      console.log(`[eTapestry] Email search result:`, account ? `Found: ${account.name}` : 'Not found');
      return account;
    } catch (error: any) {
      console.error('[eTapestry API Error - searchAccountByEmail]', error.message || error);
      if (error.response?.data) {
        const faultMessage = this.extractFaultFromXml(error.response.data);
        console.error('[eTapestry] Fault:', faultMessage);
      }
      return null;
    }
  }

  private buildDuplicateAccountSearchEnvelope(search: {
    name?: string;
    address?: string;
    email?: string;
    phoneNumber?: string;
    accountRoleTypes?: number;
    allowEmailOnlyMatch?: boolean;
  }): string {
    let fieldsXml = '';
    if (search.accountRoleTypes !== undefined) {
      fieldsXml += `<accountRoleTypes xsi:type="xsd:int">${search.accountRoleTypes}</accountRoleTypes>`;
    }
    if (search.address !== undefined) {
      fieldsXml += `<address xsi:type="xsd:string">${this.escapeXml(search.address)}</address>`;
    }
    if (search.allowEmailOnlyMatch !== undefined) {
      fieldsXml += `<allowEmailOnlyMatch xsi:type="xsd:boolean">${search.allowEmailOnlyMatch}</allowEmailOnlyMatch>`;
    }
    if (search.email !== undefined) {
      fieldsXml += `<email xsi:type="xsd:string">${this.escapeXml(search.email)}</email>`;
    }
    if (search.name !== undefined) {
      fieldsXml += `<name xsi:type="xsd:string">${this.escapeXml(search.name)}</name>`;
    }
    if (search.phoneNumber !== undefined) {
      fieldsXml += `<phoneNumber xsi:type="xsd:string">${this.escapeXml(search.phoneNumber)}</phoneNumber>`;
    }

    return `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope 
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" 
  xmlns:xsd="http://www.w3.org/2001/XMLSchema" 
  xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" 
  xmlns:ser="etapestryAPI/service"
  xmlns:ns1="http://java.sun.com/jax-rpc-ri/internal">
  <soapenv:Header/>
  <soapenv:Body>
    <ser:getDuplicateAccount soapenv:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/">
      <DuplicateAccountSearch_1 xsi:type="ser:DuplicateAccountSearch">${fieldsXml}</DuplicateAccountSearch_1>
    </ser:getDuplicateAccount>
  </soapenv:Body>
</soapenv:Envelope>`;
  }

  async getAccountById(id: number): Promise<EtapAccount | null> {
    try {
      await this.ensureSession();
      console.log('[eTapestry] Getting account by ID:', id);

      const response = await this.sendSoapRequest('getAccountById', {
        int_1: id,
      });

      console.log('[eTapestry] getAccountById raw response (first 500 chars):', response.substring(0, 500));
      const account = this.parseAccountFromXml(response);
      console.log(`[eTapestry] getAccountById result:`, account ? `Found: ${account.name}` : 'Not found');
      return account;
    } catch (error: any) {
      console.error('[eTapestry API Error - getAccountById]', error.message || error);
      return null;
    }
  }

  async getAccountByRef(ref: string): Promise<EtapAccount | null> {
    try {
      await this.ensureSession();
      console.log('[eTapestry] Getting account by ref:', ref);

      const response = await this.sendSoapRequest('getAccount', {
        String_1: ref,
      });

      console.log('[eTapestry] getAccount raw response (first 500 chars):', response.substring(0, 500));
      const account = this.parseAccountFromXml(response);
      console.log(`[eTapestry] getAccountByRef result:`, account ? `Found: ${account.name}` : 'Not found');
      return account;
    } catch (error: any) {
      console.error('[eTapestry API Error - getAccountByRef]', error.message || error);
      return null;
    }
  }

  async searchAccountByNameAndEmail(firstName: string, lastName: string, email: string): Promise<EtapAccount | null> {
    try {
      await this.ensureSession();
      const fullName = `${firstName} ${lastName}`.trim();
      console.log('[eTapestry] Searching by name+email using getDuplicateAccount:', fullName, email);

      const envelope = this.buildDuplicateAccountSearchEnvelope({
        email: email,
        name: fullName,
      });
      console.log('[eTapestry] Name+Email search SOAP envelope:', envelope);
      
      const headers: Record<string, string> = {
        'Content-Type': 'text/xml; charset=utf-8',
        'SOAPAction': 'getDuplicateAccount',
      };
      if (this.sessionCookie) {
        headers['Cookie'] = this.sessionCookie;
      }

      const response = await axios.post(this.serviceUrl, envelope, {
        headers,
        timeout: 60000,
        httpsAgent: new https.Agent({ rejectUnauthorized: true }),
      });

      console.log('[eTapestry] getDuplicateAccount (name+email) raw response (first 500 chars):', response.data.substring(0, 500));
      const account = this.parseAccountFromXml(response.data);
      console.log(`[eTapestry] Name+Email search result:`, account ? `Found: ${account.name}` : 'Not found');
      return account;
    } catch (error: any) {
      console.error('[eTapestry API Error - searchAccountByNameAndEmail]', error.message || error);
      if (error.response?.data) {
        const faultMessage = this.extractFaultFromXml(error.response.data);
        console.error('[eTapestry] Fault:', faultMessage);
      }
      return null;
    }
  }

  async searchAccountByNameAndPhone(firstName: string, lastName: string, phone: string): Promise<EtapAccount | null> {
    try {
      await this.ensureSession();
      const fullName = `${firstName} ${lastName}`.trim();
      console.log('[eTapestry] Searching by name+phone using getDuplicateAccount:', fullName, phone);

      const envelope = this.buildDuplicateAccountSearchEnvelope({
        name: fullName,
        phoneNumber: phone,
      });
      
      const headers: Record<string, string> = {
        'Content-Type': 'text/xml; charset=utf-8',
        'SOAPAction': 'getDuplicateAccount',
      };
      if (this.sessionCookie) {
        headers['Cookie'] = this.sessionCookie;
      }

      const response = await axios.post(this.serviceUrl, envelope, {
        headers,
        timeout: 60000,
        httpsAgent: new https.Agent({ rejectUnauthorized: true }),
      });

      const account = this.parseAccountFromXml(response.data);
      console.log(`[eTapestry] Name+Phone search result:`, account ? `Found: ${account.name}` : 'Not found');
      return account;
    } catch (error: any) {
      console.error('[eTapestry API Error - searchAccountByNameAndPhone]', error.message || error);
      return null;
    }
  }

  async smartAccountLookup(criteria: {
    accountRef?: string;
    email?: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
  }): Promise<{
    account: EtapAccount | null;
    matchType: 'account_ref' | 'email' | 'name_email' | 'name_phone' | 'none';
    potentialDuplicates: EtapAccount[];
    confidence: number;
    searchNote?: string;
  }> {
    const result = {
      account: null as EtapAccount | null,
      matchType: 'none' as 'account_ref' | 'email' | 'name_email' | 'name_phone' | 'none',
      potentialDuplicates: [] as EtapAccount[],
      confidence: 0,
      searchNote: undefined as string | undefined,
    };

    if (criteria.accountRef) {
      console.log('[eTapestry] Looking up by account ref:', criteria.accountRef);
      
      const isNumericOnly = /^\d+$/.test(criteria.accountRef.trim());
      
      if (isNumericOnly) {
        console.log('[eTapestry] Detected numeric account ID, using getAccountById');
        const account = await this.getAccountById(parseInt(criteria.accountRef, 10));
        if (account) {
          result.account = account;
          result.matchType = 'account_ref';
          result.confidence = 100;
          return result;
        }
      } else {
        const account = await this.getAccountByRef(criteria.accountRef);
        if (account) {
          result.account = account;
          result.matchType = 'account_ref';
          result.confidence = 100;
          return result;
        }
      }
    }

    if (criteria.email) {
      console.log('[eTapestry] Looking up by email:', criteria.email);
      const account = await this.searchAccountByEmail(criteria.email);
      if (account) {
        result.account = account;
        result.matchType = 'email';
        result.confidence = 95;
        return result;
      }
    }

    if (criteria.firstName && criteria.lastName && criteria.email) {
      console.log('[eTapestry] Looking up by name+email:', criteria.firstName, criteria.lastName, criteria.email);
      const account = await this.searchAccountByNameAndEmail(criteria.firstName, criteria.lastName, criteria.email);
      if (account) {
        result.account = account;
        result.matchType = 'name_email';
        result.confidence = 90;
        return result;
      }
    }

    if (criteria.firstName && criteria.lastName && criteria.phone) {
      console.log('[eTapestry] Looking up by name+phone:', criteria.firstName, criteria.lastName, criteria.phone);
      const account = await this.searchAccountByNameAndPhone(criteria.firstName, criteria.lastName, criteria.phone);
      if (account) {
        result.account = account;
        result.matchType = 'name_phone';
        result.confidence = 85;
        return result;
      }
    }

    if (criteria.firstName && criteria.lastName && !criteria.email && !criteria.phone) {
      result.searchNote = 'Name-only search not supported by eTapestry API. Requires name + (email OR phone OR address).';
      console.log('[eTapestry]', result.searchNote);
    }

    return result;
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
      
      const xml = await this.sendSoapRequest('getFunds', {
        boolean_1: true,
      });

      const funds = this.parseArrayResponse(xml, 'item');
      console.log('[eTapestry] Fetched', funds.length, 'funds');
      return funds.map((name: string) => ({
        ref: name,
        name: name,
      }));
    } catch (error: any) {
      console.error('[eTapestry API Error - getFunds]', error.message);
      return [];
    }
  }

  async getCampaigns(): Promise<EtapCampaign[]> {
    try {
      await this.ensureSession();
      
      const xml = await this.sendSoapRequest('getCampaigns', {
        boolean_1: true,
      });

      const campaigns = this.parseArrayResponse(xml, 'item');
      console.log('[eTapestry] Fetched', campaigns.length, 'campaigns');
      return campaigns.map((name: string) => ({
        ref: name,
        name: name,
      }));
    } catch (error: any) {
      console.error('[eTapestry API Error - getCampaigns]', error.message);
      return [];
    }
  }

  async getDefinedFields(): Promise<EtapDefinedField[]> {
    try {
      await this.ensureSession();
      
      const requestXml = `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope 
  xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" 
  xmlns:xsd="http://www.w3.org/2001/XMLSchema" 
  xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" 
  xmlns:ser="etapestryAPI/service">
  <soapenv:Header/>
  <soapenv:Body>
    <ser:getDefinedFields soapenv:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/">
      <PagedDefinedFieldsRequest_1 xsi:type="ser:PagedDefinedFieldsRequest">
        <clearCache xsi:type="xsd:boolean">false</clearCache>
        <count xsi:type="xsd:int">100</count>
        <start xsi:type="xsd:int">0</start>
        <includeDisabledFields xsi:type="xsd:boolean">false</includeDisabledFields>
        <includeDisabledValues xsi:type="xsd:boolean">false</includeDisabledValues>
      </PagedDefinedFieldsRequest_1>
    </ser:getDefinedFields>
  </soapenv:Body>
</soapenv:Envelope>`;

      // console.log('[eTapestry] Defined Fields Request:', requestXml.substring(0, 500));
      
      const headers: Record<string, string> = {
        'Content-Type': 'text/xml; charset=utf-8',
        'SOAPAction': 'getDefinedFields',
      };

      if (this.sessionCookie) {
        headers['Cookie'] = this.sessionCookie;
      }

      const response = await axios.post(this.serviceUrl, requestXml, {
        headers,
        timeout: 60000,
        httpsAgent: new https.Agent({ rejectUnauthorized: true }),
        maxRedirects: 5,
      });

      const xml = response.data;
      const fields = this.parseDefinedFieldsResponse(xml);
      console.log('[eTapestry] Fetched', fields.length, 'defined fields');
      return fields;
    } catch (error: any) {
      const faultMessage = this.extractFaultFromXml(error.response?.data || '');
      console.error('[eTapestry API Error - getDefinedFields]', faultMessage || error.message);
      return [];
    }
  }

  private parseArrayResponse(xml: string, itemTag: string = 'item'): string[] {
    const items: string[] = [];
    const regex = new RegExp(`<${itemTag}[^>]*>([^<]*)</${itemTag}>`, 'gi');
    let match;
    while ((match = regex.exec(xml)) !== null) {
      items.push(match[1]);
    }
    return items;
  }

  private parseDefinedFieldsResponse(xml: string): EtapDefinedField[] {
    const fields: EtapDefinedField[] = [];
    
    const fieldRegex = /<ns0:DefinedField[^>]*id="[^"]*"[^>]*xsi:type="ns0:DefinedField"[^>]*>([\s\S]*?)<\/ns0:DefinedField>/gi;
    let match;
    
    while ((match = fieldRegex.exec(xml)) !== null) {
      const fieldXml = match[1];
      
      const nameMatch = fieldXml.match(/<name[^>]*>([^<]*)<\/name>/i);
      const refMatch = fieldXml.match(/<ref[^>]*>([^<]*)<\/ref>/i);
      const dataTypeMatch = fieldXml.match(/<dataType[^>]*>(\d+)<\/dataType>/i);
      const categoryMatch = fieldXml.match(/<category[^>]*>([^<]*)<\/category>/i);
      
      if (nameMatch) {
        const dataTypeCode = dataTypeMatch ? parseInt(dataTypeMatch[1]) : 0;
        const dataTypeMap: { [key: number]: string } = {
          0: 'Text',
          1: 'Date',
          2: 'Number',
          3: 'Currency',
          4: 'Boolean',
          5: 'Month/Day',
          6: 'Month/Year',
        };
        
        fields.push({
          ref: refMatch?.[1] || nameMatch[1],
          name: nameMatch[1],
          dataType: dataTypeMap[dataTypeCode] || 'Text',
          category: categoryMatch?.[1],
        });
      }
    }
    
    return fields;
  }

  async getApproaches(): Promise<Array<{ ref: string; name: string }>> {
    try {
      await this.ensureSession();
      
      const xml = await this.sendSoapRequest('getApproaches', {});
      const approaches = this.parseArrayResponse(xml, 'item');
      console.log('[eTapestry] Fetched', approaches.length, 'approaches');
      return approaches.map((name: string) => ({
        ref: name,
        name: name,
      }));
    } catch (error: any) {
      console.error('[eTapestry API Error - getApproaches]', error.message);
      return [];
    }
  }

  async logout(): Promise<void> {
    if (!this.isLoggedIn) {
      return;
    }

    try {
      await this.sendSoapRequest('logout', {});
      console.log('[eTapestry] Logged out successfully');
    } catch (error: any) {
      console.error('[eTapestry] Logout error:', error.message);
    } finally {
      this.isLoggedIn = false;
      this.sessionCookie = null;
    }
  }

  isAuthenticated(): boolean {
    return this.isLoggedIn;
  }
}

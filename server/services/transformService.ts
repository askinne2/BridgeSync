import type { EtapAccount, EtapGift } from '../api/etapestry';
import type { NormalizedGivebutterTransaction } from '../utils/givebutterNormalizer';

export class TransformService {
  /**
   * Transform phone string to eTapestry format
   * Input: "(864) 123-4567" or "864-123-4567"
   * Output: [{ type: "Voice", number: "8641234567" }]
   */
  static transformPhones(phoneString?: string): Array<{ type: string; number: string }> {
    if (!phoneString) return [];
    
    const cleaned = phoneString.replace(/\D/g, '');
    
    if (cleaned.length === 0) return [];
    
    return [{ type: 'Voice', number: cleaned }];
  }

  /**
   * Transform Givebutter transaction to eTapestry Account
   * Uses normalized transaction data
   */
  static transformToEtapAccount(
    transaction: NormalizedGivebutterTransaction,
    udfMap: Record<string, string>
  ): EtapAccount {
    const contact = transaction.contact;
    const firstName = contact.first_name || 'Unknown';
    const lastName = contact.last_name || 'Donor';

    const account: EtapAccount = {
      accountType: 1,
      firstName: firstName,
      lastName: lastName,
      sortName: `${lastName}, ${firstName}`,
      email: contact.email || undefined,
      phones: this.transformPhones(contact.phone),
      address: contact.address?.line1,
      city: contact.address?.city,
      state: contact.address?.state,
      postalCode: contact.address?.postal_code,
      country: contact.address?.country || 'US',
      personaType: 'Personal',
      accountDefinedValues: [],
    };

    const dataSourceFieldName = 'Data Source (Account)';
    if (udfMap[dataSourceFieldName]) {
      account.accountDefinedValues = [
        {
          fieldName: dataSourceFieldName,
          value: 'Givebutter',
        },
      ];
    }

    return account;
  }

  /**
   * Transform Givebutter transaction to eTapestry Gift
   * Uses normalized transaction data
   */
  static transformToEtapGift(
    transaction: NormalizedGivebutterTransaction,
    accountRef: string,
    fundsMap: Record<string, string>,
    campaignsMap: Record<string, string>,
    defaultFund: string = 'General Operating'
  ): EtapGift {
    const gift: EtapGift = {
      accountRef,
      date: transaction.created_at,
      amount: parseFloat(transaction.amount),
      fund: defaultFund,
      note: `Givebutter Transaction ID: ${transaction.id}`,
      definedValues: [],
    };

    if (transaction.campaign?.name) {
      const campaignRef = campaignsMap[transaction.campaign.name];
      if (campaignRef) {
        gift.campaign = transaction.campaign.name;
      }
    }

    const fundName = 'General Operating';
    const fundRef = fundsMap[fundName];
    if (fundRef) {
      gift.fund = fundName;
    }

    return gift;
  }

  /**
   * Generate sortName from first/last name
   */
  static generateSortName(firstName: string, lastName: string): string {
    return `${lastName}, ${firstName}`;
  }
}

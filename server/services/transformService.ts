import type { GivebutterTransaction } from '../api/givebutter';
import type { EtapAccount, EtapGift } from '../api/etapestry';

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
   * Transform Givebutter address to eTapestry format
   */
  static transformAddress(givebutterAddress?: any): { address?: string; city?: string; state?: string; postalCode?: string; country?: string } | undefined {
    if (!givebutterAddress) return undefined;
    
    return {
      address: givebutterAddress.line1,
      city: givebutterAddress.city,
      state: givebutterAddress.state,
      postalCode: givebutterAddress.postal_code,
      country: givebutterAddress.country || 'US',
    };
  }

  /**
   * Transform Givebutter transaction to eTapestry Account
   */
  static transformToEtapAccount(
    transaction: GivebutterTransaction,
    udfMap: Record<string, string>
  ): EtapAccount {
    const contact = transaction.contact;
    const firstName = contact?.first_name || 'Unknown';
    const lastName = contact?.last_name || 'Donor';

    const addressData = this.transformAddress(contact?.address);

    const account: EtapAccount = {
      accountType: 1,
      firstName: firstName,
      lastName: lastName,
      sortName: `${lastName}, ${firstName}`,
      email: contact?.email,
      phones: this.transformPhones(contact?.phone),
      address: addressData?.address,
      city: addressData?.city,
      state: addressData?.state,
      postalCode: addressData?.postalCode,
      country: addressData?.country,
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
   */
  static transformToEtapGift(
    transaction: GivebutterTransaction,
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

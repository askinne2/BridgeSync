import type { GivebutterTransaction } from '../api/givebutter';
import type { EtapAccount, EtapGift } from '../api/etapestry';

export class TransformService {
  /**
   * Transform phone string to eTapestry format
   * Input: "(864) 123-4567" or "864-123-4567"
   * Output: [{ type: 1, number: "8641234567" }]
   */
  static transformPhones(phoneString?: string): Array<{ type: number; number: string }> {
    if (!phoneString) return [];
    
    // Remove all non-digit characters
    const cleaned = phoneString.replace(/\D/g, '');
    
    if (cleaned.length === 0) return [];
    
    return [{ type: 1, number: cleaned }]; // type 1 = Voice
  }

  /**
   * Transform Givebutter address to eTapestry format
   */
  static transformAddress(givebutterAddress?: any): EtapAccount['address'] | undefined {
    if (!givebutterAddress) return undefined;
    
    return {
      street: givebutterAddress.line1,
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
    const contact = transaction.contact || {};
    const firstName = contact.first_name || 'Unknown';
    const lastName = contact.last_name || 'Donor';

    const account: EtapAccount = {
      accountType: 1, // 1 = Individual
      name: {
        first: firstName,
        last: lastName,
      },
      sortName: `${lastName}, ${firstName}`,
      email: contact.email,
      phones: this.transformPhones(contact.phone),
      address: this.transformAddress(contact.address),
      accountDefinedValues: [],
    };

    // Add "Data Source" UDF if available
    const dataSourceFieldId = udfMap['Data Source (Account)'];
    if (dataSourceFieldId) {
      account.accountDefinedValues = [
        {
          fieldId: dataSourceFieldId,
          value: 'Givebutter',
          dataType: 'Text',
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
    fundsMap: Record<string, number>,
    campaignsMap: Record<string, number>,
    defaultFundId: number = 1
  ): EtapGift {
    const gift: EtapGift = {
      accountRef,
      date: transaction.created_at,
      amount: parseFloat(transaction.amount),
      fund: defaultFundId,
      giftType: transaction.recurring ? 2 : 0, // 2 = Recurring, 0 = Cash
      note: `Givebutter Transaction ID: ${transaction.id}`,
    };

    // Map campaign if available
    if (transaction.campaign?.name) {
      const campaignId = campaignsMap[transaction.campaign.name];
      if (campaignId) {
        gift.campaign = campaignId;
      }
    }

    // Try to map fund (could be based on campaign or other logic)
    // For now, use default fund
    const fundName = 'General Operating';
    const fundId = fundsMap[fundName];
    if (fundId) {
      gift.fund = fundId;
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

export interface NormalizedGivebutterTransaction {
  id: string;
  created_at: string;
  amount: string;
  recurring: boolean;
  payment_method: string;
  campaign: {
    id: string;
    name: string;
    code: string;
  } | null;
  contact: {
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
    address: {
      line1: string;
      city: string;
      state: string;
      postal_code: string;
      country: string;
    } | null;
  };
  raw: any;
}

function ensureString(value: any): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  return '';
}

export function normalizeGivebutterTransaction(rawTxn: any): NormalizedGivebutterTransaction {
  const firstName = ensureString(rawTxn.first_name) || ensureString(rawTxn.contact?.first_name);
  const lastName = ensureString(rawTxn.last_name) || ensureString(rawTxn.contact?.last_name);
  const email = ensureString(rawTxn.email) || ensureString(rawTxn.contact?.email);
  const phone = ensureString(rawTxn.phone) || ensureString(rawTxn.contact?.phone);

  let address: NormalizedGivebutterTransaction['contact']['address'] = null;

  if (typeof rawTxn.address === 'object' && rawTxn.address) {
    // Givebutter uses address_1, address_2 format
    const line1 = ensureString(rawTxn.address.address_1) || 
                  ensureString(rawTxn.address.line1) || 
                  ensureString(rawTxn.address.address) || 
                  ensureString(rawTxn.address.street);
    const line2 = ensureString(rawTxn.address.address_2);
    let fullAddress = line1;
    if (line2 && line1) {
      fullAddress = `${line1}, ${line2}`;
    } else if (line2 && !line1) {
      fullAddress = line2;
    }
    address = {
      line1: fullAddress,
      city: ensureString(rawTxn.address.city),
      state: ensureString(rawTxn.address.state) || ensureString(rawTxn.address.region),
      postal_code: ensureString(rawTxn.address.zipcode) || ensureString(rawTxn.address.postal_code) || ensureString(rawTxn.address.zip) || ensureString(rawTxn.address.postcode),
      country: ensureString(rawTxn.address.country) || 'US',
    };
  } else if (typeof rawTxn.address === 'string' && rawTxn.address) {
    address = {
      line1: rawTxn.address,
      city: '',
      state: '',
      postal_code: '',
      country: 'US',
    };
  } else if (rawTxn.contact?.address) {
    if (typeof rawTxn.contact.address === 'object') {
      const line1 = ensureString(rawTxn.contact.address.address_1) || ensureString(rawTxn.contact.address.line1);
      const line2 = ensureString(rawTxn.contact.address.address_2);
      let fullAddress = line1;
      if (line2 && line1) {
        fullAddress = `${line1}, ${line2}`;
      } else if (line2 && !line1) {
        fullAddress = line2;
      }
      address = {
        line1: fullAddress,
        city: ensureString(rawTxn.contact.address.city),
        state: ensureString(rawTxn.contact.address.state),
        postal_code: ensureString(rawTxn.contact.address.zipcode) || ensureString(rawTxn.contact.address.postal_code),
        country: ensureString(rawTxn.contact.address.country) || 'US',
      };
    } else if (typeof rawTxn.contact.address === 'string') {
      address = {
        line1: rawTxn.contact.address,
        city: '',
        state: '',
        postal_code: '',
        country: 'US',
      };
    }
  }

  let campaign: NormalizedGivebutterTransaction['campaign'] = null;
  if (rawTxn.campaign?.id || rawTxn.campaign?.name) {
    campaign = {
      id: ensureString(rawTxn.campaign.id),
      name: ensureString(rawTxn.campaign.name),
      code: ensureString(rawTxn.campaign.code),
    };
  } else if (rawTxn.campaign_id || rawTxn.campaign_code || rawTxn.giving_space || rawTxn.campaign_title) {
    campaign = {
      id: ensureString(rawTxn.campaign_id),
      name: ensureString(rawTxn.giving_space) || ensureString(rawTxn.campaign_title) || ensureString(rawTxn.campaign_code),
      code: ensureString(rawTxn.campaign_code),
    };
  }

  const isRecurring = rawTxn.recurring === true || rawTxn.is_recurring === true || !!rawTxn.plan_id;

  return {
    id: ensureString(rawTxn.id) || ensureString(rawTxn.number),
    created_at: ensureString(rawTxn.created_at) || ensureString(rawTxn.transacted_at) || new Date().toISOString(),
    amount: ensureString(rawTxn.amount) || ensureString(rawTxn.donated) || '0',
    recurring: isRecurring,
    payment_method: ensureString(rawTxn.payment_method) || ensureString(rawTxn.method) || 'Unknown',
    campaign,
    contact: {
      first_name: firstName,
      last_name: lastName,
      email,
      phone,
      address,
    },
    raw: rawTxn,
  };
}

export function getFullName(txn: NormalizedGivebutterTransaction): string {
  const name = `${txn.contact.first_name} ${txn.contact.last_name}`.trim();
  return name || 'Anonymous';
}

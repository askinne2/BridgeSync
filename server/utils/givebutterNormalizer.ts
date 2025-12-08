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

export function normalizeGivebutterTransaction(rawTxn: any): NormalizedGivebutterTransaction {
  const firstName = rawTxn.first_name || rawTxn.contact?.first_name || '';
  const lastName = rawTxn.last_name || rawTxn.contact?.last_name || '';
  const email = rawTxn.email || rawTxn.contact?.email || '';
  const phone = rawTxn.phone || rawTxn.contact?.phone || '';

  let address: NormalizedGivebutterTransaction['contact']['address'] = null;

  if (typeof rawTxn.address === 'object' && rawTxn.address) {
    address = {
      line1: rawTxn.address.line1 || rawTxn.address.address || rawTxn.address.street || '',
      city: rawTxn.address.city || '',
      state: rawTxn.address.state || rawTxn.address.region || '',
      postal_code: rawTxn.address.postal_code || rawTxn.address.zip || rawTxn.address.postcode || '',
      country: rawTxn.address.country || 'US',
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
      address = {
        line1: rawTxn.contact.address.line1 || '',
        city: rawTxn.contact.address.city || '',
        state: rawTxn.contact.address.state || '',
        postal_code: rawTxn.contact.address.postal_code || '',
        country: rawTxn.contact.address.country || 'US',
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
      id: rawTxn.campaign.id || '',
      name: rawTxn.campaign.name || '',
      code: rawTxn.campaign.code || '',
    };
  } else if (rawTxn.campaign_id || rawTxn.campaign_code || rawTxn.giving_space) {
    campaign = {
      id: rawTxn.campaign_id || '',
      name: rawTxn.giving_space || rawTxn.campaign_code || '',
      code: rawTxn.campaign_code || '',
    };
  }

  const isRecurring = rawTxn.recurring === true || !!rawTxn.plan_id;

  return {
    id: rawTxn.id || rawTxn.number || '',
    created_at: rawTxn.created_at || rawTxn.transacted_at || new Date().toISOString(),
    amount: rawTxn.amount || rawTxn.donated || '0',
    recurring: isRecurring,
    payment_method: rawTxn.payment_method || rawTxn.method || 'Unknown',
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

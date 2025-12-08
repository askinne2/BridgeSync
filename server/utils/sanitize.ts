export function sanitizeName(name: string | null | undefined): string {
  if (!name) return '';
  
  return name
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export function sanitizeEmail(email: string | null | undefined): string {
  if (!email) return '';
  
  return email
    .trim()
    .toLowerCase()
    .replace(/\s/g, '');
}

export function sanitizePhone(phone: string | null | undefined): string {
  if (!phone) return '';
  
  const digitsOnly = phone.replace(/\D/g, '');
  
  if (digitsOnly.length === 10) {
    return `(${digitsOnly.slice(0, 3)}) ${digitsOnly.slice(3, 6)}-${digitsOnly.slice(6)}`;
  } else if (digitsOnly.length === 11 && digitsOnly.startsWith('1')) {
    const withoutCountryCode = digitsOnly.slice(1);
    return `(${withoutCountryCode.slice(0, 3)}) ${withoutCountryCode.slice(3, 6)}-${withoutCountryCode.slice(6)}`;
  }
  
  return digitsOnly;
}

export function sanitizeAddress(address: string | null | undefined): string {
  if (!address) return '';
  
  return address
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/,\s+/g, ', ');
}

const NAME_VARIATIONS: Record<string, string[]> = {
  'robert': ['bob', 'rob', 'bobby', 'robby'],
  'william': ['bill', 'will', 'billy', 'willy'],
  'richard': ['dick', 'rick', 'ricky'],
  'james': ['jim', 'jimmy', 'jamie'],
  'michael': ['mike', 'mikey'],
  'thomas': ['tom', 'tommy'],
  'daniel': ['dan', 'danny'],
  'joseph': ['joe', 'joey'],
  'david': ['dave', 'davey'],
  'matthew': ['matt', 'matty'],
  'elizabeth': ['liz', 'lizzy', 'beth', 'betty'],
  'margaret': ['maggie', 'meg', 'peggy'],
  'jennifer': ['jen', 'jenny'],
  'catherine': ['cathy', 'kate', 'kathy'],
  'katherine': ['kate', 'kathy', 'katie'],
  'patricia': ['pat', 'patty', 'tricia'],
  'christine': ['chris', 'christy', 'tina'],
  'christopher': ['chris', 'topher'],
  'anthony': ['tony'],
  'andrew': ['andy', 'drew'],
  'benjamin': ['ben', 'benny'],
  'charles': ['charlie', 'chuck'],
  'edward': ['ed', 'eddie', 'ted'],
  'frederick': ['fred', 'freddy'],
  'gerald': ['gerry', 'jerry'],
  'gregory': ['greg'],
  'henry': ['hank', 'harry'],
  'jonathan': ['jon', 'johnny'],
  'lawrence': ['larry'],
  'leonard': ['leo', 'lenny'],
  'nicholas': ['nick', 'nicky'],
  'peter': ['pete'],
  'raymond': ['ray'],
  'ronald': ['ron', 'ronny'],
  'samuel': ['sam', 'sammy'],
  'stephen': ['steve', 'stevie'],
  'steven': ['steve', 'stevie'],
  'theodore': ['ted', 'teddy'],
  'timothy': ['tim', 'timmy'],
  'victor': ['vic'],
  'walter': ['walt', 'wally'],
  'alexander': ['alex', 'al'],
  'alexandra': ['alex', 'alexa', 'lexi'],
  'amanda': ['mandy'],
  'deborah': ['deb', 'debbie'],
  'dorothy': ['dot', 'dotty'],
  'helen': ['ellie'],
  'judith': ['judy', 'judi'],
  'nancy': ['nan'],
  'rebecca': ['becky', 'becca'],
  'susan': ['sue', 'suzy'],
  'victoria': ['vicky', 'tori'],
  'virginia': ['ginny'],
};

export function getNormalizedName(name: string): string {
  const lowerName = name.toLowerCase().trim();
  
  for (const [formal, nicknames] of Object.entries(NAME_VARIATIONS)) {
    if (lowerName === formal || nicknames.includes(lowerName)) {
      return formal;
    }
  }
  
  return lowerName;
}

export function namesMatch(name1: string, name2: string): boolean {
  const normalized1 = getNormalizedName(name1);
  const normalized2 = getNormalizedName(name2);
  return normalized1 === normalized2;
}

export function calculateNameSimilarity(name1: string, name2: string): number {
  const n1 = name1.toLowerCase().trim();
  const n2 = name2.toLowerCase().trim();
  
  if (n1 === n2) return 1.0;
  if (namesMatch(n1, n2)) return 0.95;
  
  if (n1.length === 0 || n2.length === 0) return 0;
  
  const longer = n1.length > n2.length ? n1 : n2;
  const shorter = n1.length > n2.length ? n2 : n1;
  
  if (longer.includes(shorter)) {
    return shorter.length / longer.length * 0.9;
  }
  
  const distance = levenshteinDistance(n1, n2);
  const maxLength = Math.max(n1.length, n2.length);
  return Math.max(0, 1 - distance / maxLength);
}

function levenshteinDistance(str1: string, str2: string): number {
  const m = str1.length;
  const n = str2.length;
  
  const dp: number[][] = Array(m + 1).fill(null).map(() => Array(n + 1).fill(0));
  
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (str1[i - 1] === str2[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }
  
  return dp[m][n];
}

export interface SanitizedContact {
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
}

export function sanitizeContact(contact: {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  address?: {
    line1?: string;
    city?: string;
    state?: string;
    postal_code?: string;
  };
}): SanitizedContact {
  const firstName = sanitizeName(contact.first_name);
  const lastName = sanitizeName(contact.last_name);
  
  return {
    firstName,
    lastName,
    fullName: [firstName, lastName].filter(Boolean).join(' '),
    email: sanitizeEmail(contact.email),
    phone: sanitizePhone(contact.phone),
    address: sanitizeAddress(contact.address?.line1),
    city: sanitizeName(contact.address?.city),
    state: contact.address?.state?.toUpperCase().trim() || '',
    postalCode: contact.address?.postal_code?.trim() || '',
  };
}

import { useState } from "react";
import { Layout } from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Search, User, Mail, Phone, MapPin, Building, AlertCircle, CheckCircle2, Info, Users } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

interface EtapAccount {
  ref?: string;
  id?: number;
  name?: string;
  firstName?: string;
  lastName?: string;
  sortName?: string;
  email?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  personaType?: string;
  phones?: Array<{ type: string; number: string }>;
  accountDefinedValues?: Array<{ fieldName: string; value: string }>;
}

interface LookupResult {
  found: boolean;
  matchType: 'account_ref' | 'email' | 'name_email' | 'name_phone' | 'none';
  confidence: number;
  account: EtapAccount | null;
  potentialDuplicates: EtapAccount[];
  searchCriteria: {
    accountRef?: string;
    email?: string;
    firstName?: string;
    lastName?: string;
  };
  searchNote?: string;
}

async function lookupAccount(params: {
  accountRef?: string;
  email?: string;
  fullName?: string;
}) {
  const searchParams = new URLSearchParams();
  if (params.accountRef) searchParams.set('accountRef', params.accountRef);
  if (params.email) searchParams.set('email', params.email);
  if (params.fullName) searchParams.set('fullName', params.fullName);
  
  const response = await fetch(`/api/etapestry/lookup?${searchParams}`);
  if (!response.ok) throw new Error('Failed to lookup account');
  return response.json() as Promise<LookupResult>;
}

async function fetchMetadata() {
  const response = await fetch('/api/etapestry/metadata');
  if (!response.ok) throw new Error('Failed to fetch metadata');
  return response.json();
}

export default function EtapestryTest() {
  const [searchType, setSearchType] = useState<'accountRef' | 'email' | 'name'>('email');
  const [accountRef, setAccountRef] = useState('');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [lookupResult, setLookupResult] = useState<LookupResult | null>(null);

  const { data: metadata, isLoading: metadataLoading } = useQuery({
    queryKey: ['etapestry-metadata'],
    queryFn: fetchMetadata,
    staleTime: 300000,
  });

  const lookupMutation = useMutation({
    mutationFn: lookupAccount,
    onSuccess: (data) => {
      setLookupResult(data);
    },
  });

  const handleSearch = () => {
    const params: { accountRef?: string; email?: string; fullName?: string } = {};
    
    if (searchType === 'accountRef' && accountRef) {
      params.accountRef = accountRef;
    } else if (searchType === 'email' && email) {
      params.email = email;
    } else if (searchType === 'name' && fullName) {
      params.fullName = fullName;
    }
    
    if (Object.keys(params).length > 0) {
      lookupMutation.mutate(params);
    }
  };

  const getMatchTypeColor = (matchType: string) => {
    switch (matchType) {
      case 'account_ref': return 'bg-green-100 text-green-700';
      case 'email': return 'bg-blue-100 text-blue-700';
      case 'name_email': return 'bg-purple-100 text-purple-700';
      case 'name_phone': return 'bg-amber-100 text-amber-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getMatchTypeLabel = (matchType: string) => {
    switch (matchType) {
      case 'account_ref': return 'Account ID';
      case 'email': return 'Email';
      case 'name_email': return 'Name + Email';
      case 'name_phone': return 'Name + Phone';
      default: return 'None';
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 90) return 'text-green-600';
    if (confidence >= 70) return 'text-blue-600';
    if (confidence >= 50) return 'text-amber-600';
    return 'text-red-600';
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight" data-testid="page-title">eTapestry Test</h1>
            <p className="text-sm md:text-base text-muted-foreground mt-1">Smart account lookup with duplicate detection</p>
          </div>
          <div className="flex gap-2">
            <Badge variant="secondary" className="gap-1" data-testid="badge-funds-count">
              <Building className="w-3 h-3" />
              {metadata?.funds?.length || 0} Funds
            </Badge>
            <Badge variant="secondary" className="gap-1" data-testid="badge-campaigns-count">
              {metadata?.campaigns?.length || 0} Campaigns
            </Badge>
            <Badge variant="secondary" className="gap-1" data-testid="badge-udfs-count">
              {metadata?.udfs?.length || 0} UDFs
            </Badge>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Account Lookup</CardTitle>
            <CardDescription>
              Search for accounts using account number, email, or name. The system will cascade through search methods to find the best match.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={searchType} onValueChange={(v) => setSearchType(v as any)} className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="accountRef" data-testid="tab-accountRef">Account #</TabsTrigger>
                <TabsTrigger value="email" data-testid="tab-email">Email</TabsTrigger>
                <TabsTrigger value="name" data-testid="tab-name">Name</TabsTrigger>
              </TabsList>

              <TabsContent value="accountRef" className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="accountRef">Account Reference Number</Label>
                  <Input 
                    id="accountRef" 
                    placeholder="e.g. 12345"
                    value={accountRef}
                    onChange={(e) => setAccountRef(e.target.value)}
                    data-testid="input-accountRef"
                  />
                  <p className="text-xs text-muted-foreground">Direct lookup by eTapestry account reference (100% confidence)</p>
                </div>
              </TabsContent>

              <TabsContent value="email" className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email Address</Label>
                  <Input 
                    id="email" 
                    type="email"
                    placeholder="donor@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    data-testid="input-email"
                  />
                  <p className="text-xs text-muted-foreground">Email will be sanitized (lowercase, trimmed) before lookup</p>
                </div>
              </TabsContent>

              <TabsContent value="name" className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="fullName">Full Name</Label>
                  <Input 
                    id="fullName" 
                    placeholder="John Smith"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    data-testid="input-fullName"
                  />
                  <Alert variant="default" className="mt-2">
                    <Info className="h-4 w-4" />
                    <AlertDescription className="text-xs">
                      <strong>API Limitation:</strong> eTapestry requires name + (email OR phone OR address) for duplicate searches. 
                      Name-only search is not supported. Use email search for best results.
                    </AlertDescription>
                  </Alert>
                </div>
              </TabsContent>
            </Tabs>
          </CardContent>
          <CardFooter>
            <Button 
              onClick={handleSearch} 
              disabled={lookupMutation.isPending}
              className="gap-2"
              data-testid="button-search"
            >
              <Search className="w-4 h-4" />
              {lookupMutation.isPending ? 'Searching...' : 'Search eTapestry'}
            </Button>
          </CardFooter>
        </Card>

        {lookupMutation.isError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Error</AlertTitle>
            <AlertDescription>
              Failed to lookup account. Make sure eTapestry API keys are configured.
            </AlertDescription>
          </Alert>
        )}

        {lookupResult && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2" data-testid="text-lookup-status">
                  {lookupResult.found ? (
                    <><CheckCircle2 className="w-5 h-5 text-green-600" /> Account Found</>
                  ) : lookupResult.potentialDuplicates.length > 0 ? (
                    <><Users className="w-5 h-5 text-amber-600" /> Multiple Matches</>
                  ) : (
                    <><Info className="w-5 h-5 text-blue-600" /> No Match Found</>
                  )}
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Badge className={getMatchTypeColor(lookupResult.matchType)} data-testid="badge-match-type">
                    {getMatchTypeLabel(lookupResult.matchType)}
                  </Badge>
                  <span className={`font-bold ${getConfidenceColor(lookupResult.confidence)}`} data-testid="text-confidence">
                    {lookupResult.confidence}% confidence
                  </span>
                </div>
              </div>
              <CardDescription>
                Searched with: {Object.entries(lookupResult.searchCriteria)
                  .filter(([_, v]) => v)
                  .map(([k, v]) => `${k}: "${v}"`)
                  .join(', ') || 'No criteria'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              {lookupResult.account ? (
                <AccountCard account={lookupResult.account} />
              ) : lookupResult.potentialDuplicates.length > 0 ? (
                <div className="space-y-4">
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>Potential Duplicates Found</AlertTitle>
                    <AlertDescription>
                      {lookupResult.potentialDuplicates.length} account(s) matched your search. Review and select the correct one to avoid creating duplicates.
                    </AlertDescription>
                  </Alert>
                  <div className="grid gap-4">
                    {lookupResult.potentialDuplicates.map((account, idx) => (
                      <AccountCard key={account.ref || idx} account={account} variant="compact" />
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <User className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No matching account found in eTapestry.</p>
                  <p className="text-sm mt-2">A new account would need to be created for this donor.</p>
                  {lookupResult.searchNote && (
                    <Alert variant="default" className="mt-4 text-left">
                      <Info className="h-4 w-4" />
                      <AlertDescription className="text-sm">
                        {lookupResult.searchNote}
                      </AlertDescription>
                    </Alert>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}

function AccountCard({ account, variant = 'full' }: { account: EtapAccount; variant?: 'full' | 'compact' }) {
  return (
    <div className={`p-4 border rounded-lg ${variant === 'compact' ? 'bg-muted/30' : 'bg-card'}`}>
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="font-semibold text-lg">{account.name || `${account.firstName} ${account.lastName}`}</h3>
          <p className="text-sm text-muted-foreground font-mono">Ref: {account.ref || 'N/A'}</p>
        </div>
        <Badge variant="outline">{account.personaType || 'Unknown'}</Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm">
            <User className="w-4 h-4 text-blue-600" />
            <span className="font-medium">Name:</span>
            <span>{account.firstName} {account.lastName}</span>
          </div>
          <div className="flex items-center gap-2 text-sm">
            <Mail className="w-4 h-4 text-red-600" />
            <span className="font-medium">Email:</span>
            <span className="font-mono">{account.email || 'N/A'}</span>
          </div>
          {account.phones && account.phones.length > 0 && (
            <div className="flex items-center gap-2 text-sm">
              <Phone className="w-4 h-4 text-green-600" />
              <span className="font-medium">Phone:</span>
              <span className="font-mono">{account.phones[0].number}</span>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <div className="flex items-start gap-2 text-sm">
            <MapPin className="w-4 h-4 text-orange-600 mt-0.5" />
            <span className="font-medium">Address:</span>
            <span>
              {[account.address, account.city, account.state, account.postalCode]
                .filter(Boolean)
                .join(', ') || 'N/A'}
            </span>
          </div>
        </div>
      </div>

      {variant === 'full' && account.accountDefinedValues && account.accountDefinedValues.length > 0 && (
        <div className="mt-4 pt-4 border-t">
          <h4 className="font-medium text-sm mb-2">Custom Fields (UDFs)</h4>
          <div className="grid grid-cols-2 gap-2">
            {account.accountDefinedValues.slice(0, 6).map((dv, idx) => (
              <div key={idx} className="text-xs">
                <span className="font-medium">{dv.fieldName}:</span> {dv.value}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

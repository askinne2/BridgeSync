import { useState } from "react";
import { Layout } from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useQuery, useMutation } from "@tanstack/react-query";
import { RefreshCw, User, Mail, Phone, MapPin, DollarSign, Calendar, CreditCard, Repeat, Upload, CheckCircle, XCircle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

interface GivebutterTransaction {
  id: string;
  createdAt: string;
  amount: number;
  recurring: boolean;
  paymentMethod: string;
  campaign: string;
  campaignId?: string;
  contact: {
    firstName: string;
    lastName: string;
    fullName: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    state: string;
    postalCode: string;
  } | null;
  raw: any;
}

async function fetchTransactions(days: number, limit: number) {
  const response = await fetch(`/api/givebutter/transactions?days=${days}&limit=${limit}`);
  if (!response.ok) throw new Error('Failed to fetch transactions');
  return response.json();
}

async function syncTransaction(txn: GivebutterTransaction) {
  const response = await fetch(`/api/sync/transaction/${txn.id}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ transaction: txn.raw }),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to sync transaction');
  }
  return response.json();
}

async function dryRunTransaction(txn: GivebutterTransaction) {
  const response = await fetch(`/api/sync/dry-run/${txn.id}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ transaction: txn.raw }),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to run dry run');
  }
  return response.json();
}

interface SyncResult {
  transactionId: string;
  success: boolean;
  message?: string;
  accountRef?: string;
  giftRef?: string;
  error?: string;
}

interface DryRunResult {
  transactionId: string;
  alreadySynced: boolean;
  existingSyncStatus: string | null;
  donor: {
    name: string;
    email: string;
    phone: string;
    address: { line1: string; city: string; state: string; postalCode: string };
  };
  accountAction: 'create' | 'update';
  existingAccountRef: string | null;
  existingAccountName: string | null;
  campaign: { name: string; matchStatus: 'matched' | 'not_found' | 'none'; availableCampaigns: string[] };
  fund: { name: string; matchStatus: 'matched' | 'not_found'; availableFunds: string[] };
  giftAmount: number;
  giftDate: string;
  paymentMethod: string;
  isRecurring: boolean;
}

export default function GivebutterTest() {
  const [days, setDays] = useState(7);
  const [limit, setLimit] = useState(25);
  const [syncResults, setSyncResults] = useState<Record<string, SyncResult>>({});
  const [dryRunResults, setDryRunResults] = useState<Record<string, DryRunResult>>({});

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['givebutter-transactions', days, limit],
    queryFn: () => fetchTransactions(days, limit),
    staleTime: 60000,
  });

  const syncMutation = useMutation({
    mutationFn: syncTransaction,
    onSuccess: (result, txn) => {
      setSyncResults(prev => ({ ...prev, [txn.id]: result }));
      if (result.success) {
        toast.success(`Synced transaction #${txn.id} to eTapestry`);
      } else {
        toast.error(`Sync failed: ${result.error || result.message}`);
      }
    },
    onError: (error: Error, txn) => {
      setSyncResults(prev => ({ ...prev, [txn.id]: { transactionId: txn.id, success: false, error: error.message } }));
      toast.error(`Sync failed: ${error.message}`);
    },
  });

  const dryRunMutation = useMutation({
    mutationFn: dryRunTransaction,
    onSuccess: (result, txn) => {
      setDryRunResults(prev => ({ ...prev, [txn.id]: result }));
      toast.success(`Dry run complete for #${txn.id}`);
    },
    onError: (error: Error) => {
      toast.error(`Dry run failed: ${error.message}`);
    },
  });

  const transactions: GivebutterTransaction[] = data?.transactions || [];

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight" data-testid="page-title">Givebutter Test</h1>
            <p className="text-sm md:text-base text-muted-foreground mt-1">Fetch and view transactions from Givebutter API</p>
          </div>
          <Button 
            onClick={() => refetch()} 
            disabled={isLoading || isRefetching}
            className="gap-2"
            size="sm"
            data-testid="button-refresh"
          >
            <RefreshCw className={`w-4 h-4 ${isRefetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Filter Options</CardTitle>
            <CardDescription>Configure date range and result limit</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="days">Days to fetch</Label>
                <Input 
                  id="days" 
                  type="number" 
                  value={days} 
                  onChange={(e) => setDays(parseInt(e.target.value) || 7)}
                  min={1}
                  max={90}
                  data-testid="input-days"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="limit">Max results</Label>
                <Input 
                  id="limit" 
                  type="number" 
                  value={limit} 
                  onChange={(e) => setLimit(parseInt(e.target.value) || 25)}
                  min={1}
                  max={100}
                  data-testid="input-limit"
                />
              </div>
              <div className="space-y-2">
                <Label>Results</Label>
                <div className="h-9 flex items-center">
                  {isLoading ? (
                    <span className="text-muted-foreground">Loading...</span>
                  ) : (
                    <Badge variant="secondary" data-testid="text-result-count">
                      {data?.count || 0} transactions
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Transactions</CardTitle>
            <CardDescription>
              {data?.dateRange ? (
                <span>From {new Date(data.dateRange.from).toLocaleDateString()} to {new Date(data.dateRange.to).toLocaleDateString()}</span>
              ) : 'Loading date range...'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading transactions...</div>
            ) : transactions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No transactions found in the selected date range.</div>
            ) : (
              <Accordion type="single" collapsible className="w-full" data-testid="accordion-transactions">
                {transactions.map((txn, index) => (
                  <AccordionItem key={txn.id} value={txn.id} data-testid={`accordion-item-${txn.id}`}>
                    <AccordionTrigger className="hover:no-underline">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 text-left w-full pr-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs text-muted-foreground">#{txn.id}</span>
                          <Badge variant={txn.recurring ? "default" : "secondary"} className="text-xs">
                            {txn.recurring ? <><Repeat className="w-3 h-3 mr-1" /> Recurring</> : 'One-time'}
                          </Badge>
                        </div>
                        <div className="font-semibold text-green-600">${txn.amount.toFixed(2)}</div>
                        <div className="text-sm truncate max-w-[200px]">{txn.contact?.fullName || 'Anonymous'}</div>
                        <div className="text-xs text-muted-foreground ml-auto hidden sm:block">
                          {new Date(txn.createdAt).toLocaleString()}
                        </div>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4 bg-muted/30 rounded-lg">
                        <div className="space-y-4">
                          <div className="flex items-center justify-between flex-wrap gap-2">
                            <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Transaction Details</h4>
                            <div className="flex items-center gap-2 flex-wrap">
                              {syncResults[txn.id] ? (
                                syncResults[txn.id].success ? (
                                  <Badge variant="default" className="gap-1 bg-green-600">
                                    <CheckCircle className="w-3 h-3" />
                                    Synced
                                  </Badge>
                                ) : (
                                  <Badge variant="destructive" className="gap-1">
                                    <XCircle className="w-3 h-3" />
                                    Failed
                                  </Badge>
                                )
                              ) : null}
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => dryRunMutation.mutate(txn)}
                                disabled={dryRunMutation.isPending && dryRunMutation.variables?.id === txn.id}
                                className="gap-1"
                                data-testid={`button-dryrun-${txn.id}`}
                              >
                                {dryRunMutation.isPending && dryRunMutation.variables?.id === txn.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <RefreshCw className="w-4 h-4" />
                                )}
                                Preview
                              </Button>
                              <Button
                                size="sm"
                                variant={syncResults[txn.id]?.success ? "outline" : "default"}
                                onClick={() => syncMutation.mutate(txn)}
                                disabled={syncMutation.isPending && syncMutation.variables?.id === txn.id}
                                className="gap-1"
                                data-testid={`button-sync-${txn.id}`}
                              >
                                {syncMutation.isPending && syncMutation.variables?.id === txn.id ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <Upload className="w-4 h-4" />
                                )}
                                {syncResults[txn.id]?.success ? 'Re-sync' : 'Sync'}
                              </Button>
                            </div>
                          </div>
                          {syncResults[txn.id] && (
                            <div className={`text-xs p-2 rounded ${syncResults[txn.id].success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                              {syncResults[txn.id].success ? (
                                <div>
                                  <div>Account: {syncResults[txn.id].accountRef || 'N/A'}</div>
                                  <div>Gift: {syncResults[txn.id].giftRef || 'N/A'}</div>
                                </div>
                              ) : (
                                <div>Error: {syncResults[txn.id].error || syncResults[txn.id].message}</div>
                              )}
                            </div>
                          )}
                          {dryRunResults[txn.id] && (
                            <div className="text-xs p-3 rounded bg-blue-50 border border-blue-200 space-y-2">
                              <div className="font-semibold text-blue-800">Dry Run Preview</div>
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <span className="font-medium">Account Action:</span>{' '}
                                  <Badge variant={dryRunResults[txn.id].accountAction === 'update' ? 'default' : 'secondary'}>
                                    {dryRunResults[txn.id].accountAction === 'update' ? 'Update Existing' : 'Create New'}
                                  </Badge>
                                </div>
                                {dryRunResults[txn.id].existingAccountName && (
                                  <div>
                                    <span className="font-medium">Existing:</span> {dryRunResults[txn.id].existingAccountName}
                                  </div>
                                )}
                              </div>
                              <div className="grid grid-cols-2 gap-2">
                                <div>
                                  <span className="font-medium">Campaign:</span>{' '}
                                  <span className={dryRunResults[txn.id].campaign.matchStatus === 'matched' ? 'text-green-700' : dryRunResults[txn.id].campaign.matchStatus === 'not_found' ? 'text-red-600' : 'text-gray-500'}>
                                    {dryRunResults[txn.id].campaign.name}
                                    {dryRunResults[txn.id].campaign.matchStatus === 'matched' && ' ✓'}
                                    {dryRunResults[txn.id].campaign.matchStatus === 'not_found' && ' (not found in eTapestry)'}
                                  </span>
                                </div>
                                <div>
                                  <span className="font-medium">Fund:</span>{' '}
                                  <span className={dryRunResults[txn.id].fund.matchStatus === 'matched' ? 'text-green-700' : 'text-red-600'}>
                                    {dryRunResults[txn.id].fund.name}
                                    {dryRunResults[txn.id].fund.matchStatus === 'matched' && ' ✓'}
                                    {dryRunResults[txn.id].fund.matchStatus === 'not_found' && ' (not found)'}
                                  </span>
                                </div>
                              </div>
                              <div>
                                <span className="font-medium">Address:</span>{' '}
                                {dryRunResults[txn.id].donor.address.line1 ? (
                                  <span className="text-green-700">
                                    {[dryRunResults[txn.id].donor.address.line1, dryRunResults[txn.id].donor.address.city, dryRunResults[txn.id].donor.address.state, dryRunResults[txn.id].donor.address.postalCode].filter(Boolean).join(', ')}
                                  </span>
                                ) : (
                                  <span className="text-orange-600">No street address provided</span>
                                )}
                              </div>
                              {dryRunResults[txn.id].alreadySynced && (
                                <div className="text-orange-600 font-medium">
                                  Already synced (status: {dryRunResults[txn.id].existingSyncStatus})
                                </div>
                              )}
                            </div>
                          )}
                          <div className="space-y-2">
                            <div className="flex items-center gap-2">
                              <DollarSign className="w-4 h-4 text-green-600" />
                              <span className="text-sm font-medium">Amount:</span>
                              <span className="text-sm">${txn.amount.toFixed(2)}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Calendar className="w-4 h-4 text-blue-600" />
                              <span className="text-sm font-medium">Date:</span>
                              <span className="text-sm">{new Date(txn.createdAt).toLocaleString()}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <CreditCard className="w-4 h-4 text-purple-600" />
                              <span className="text-sm font-medium">Payment:</span>
                              <span className="text-sm">{txn.paymentMethod}</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium ml-6">Campaign:</span>
                              <span className="text-sm">{txn.campaign}</span>
                            </div>
                          </div>
                        </div>

                        {txn.contact && (
                          <div className="space-y-4">
                            <h4 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Contact (Sanitized)</h4>
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <User className="w-4 h-4 text-blue-600" />
                                <span className="text-sm font-medium">Name:</span>
                                <span className="text-sm">{txn.contact.fullName}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Mail className="w-4 h-4 text-red-600" />
                                <span className="text-sm font-medium">Email:</span>
                                <span className="text-sm font-mono">{txn.contact.email || 'N/A'}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Phone className="w-4 h-4 text-green-600" />
                                <span className="text-sm font-medium">Phone:</span>
                                <span className="text-sm font-mono">{txn.contact.phone || 'N/A'}</span>
                              </div>
                              <div className="flex items-start gap-2">
                                <MapPin className="w-4 h-4 text-orange-600 mt-0.5" />
                                <span className="text-sm font-medium">Address:</span>
                                <span className="text-sm">
                                  {[txn.contact.address, txn.contact.city, txn.contact.state, txn.contact.postalCode]
                                    .filter(Boolean)
                                    .join(', ') || 'N/A'}
                                </span>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            )}
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

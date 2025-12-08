import { useState } from "react";
import { Layout } from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";

async function fetchTransactions() {
  const response = await fetch('/api/transactions');
  if (!response.ok) throw new Error('Failed to fetch transactions');
  return response.json();
}
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { MoreHorizontal, Filter, Download, ExternalLink, UserCheck, UserPlus, ArrowRight } from "lucide-react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";

export default function Transactions() {
  const [resolveDialogOpen, setResolveDialogOpen] = useState(false);
  const [selectedTxn, setSelectedTxn] = useState<any | null>(null);
  const { toast } = useToast();
  const { data: transactions = [], isLoading } = useQuery({
    queryKey: ['transactions'],
    queryFn: fetchTransactions,
  });

  const handleResolve = (txn: any) => {
    setSelectedTxn(txn);
    setResolveDialogOpen(true);
  };

  const confirmResolution = () => {
    setResolveDialogOpen(false);
    toast({
      title: "Duplicate Resolved",
      description: `Transaction for ${selectedTxn?.donorName} has been linked to existing account.`,
    });
  };

  return (
    <Layout>
      <div className="space-y-6">
         <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Transactions</h1>
            <p className="text-sm md:text-base text-muted-foreground mt-1">History of all processed donations and pledges.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="gap-2">
              <Filter className="w-4 h-4" />
              <span className="hidden sm:inline">Filter</span>
            </Button>
            <Button variant="outline" size="sm" className="gap-2">
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Export CSV</span>
              <span className="sm:hidden">Export</span>
            </Button>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Transaction History</CardTitle>
            <CardDescription>
              View details of synced items and resolve errors.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-4">
               <Input placeholder="Search by donor name, email, or transaction ID..." className="max-w-md" />
            </div>
            
            <div className="overflow-x-auto -mx-4 sm:mx-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="whitespace-nowrap">Date</TableHead>
                  <TableHead className="whitespace-nowrap">Donor</TableHead>
                  <TableHead className="hidden md:table-cell whitespace-nowrap">Campaign / Fund</TableHead>
                  <TableHead className="whitespace-nowrap">Amount</TableHead>
                  <TableHead className="whitespace-nowrap">Status</TableHead>
                  <TableHead className="hidden lg:table-cell whitespace-nowrap">eTap Ref</TableHead>
                  <TableHead className="text-right whitespace-nowrap">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">Loading transactions...</TableCell>
                  </TableRow>
                ) : transactions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No transactions found. Configure API keys and trigger a sync.</TableCell>
                  </TableRow>
                ) : transactions.map((txn: any) => (
                  <TableRow key={txn.id}>
                    <TableCell className="font-mono text-xs sm:text-sm whitespace-nowrap">{new Date(txn.date).toLocaleDateString()}</TableCell>
                    <TableCell className="font-medium max-w-[120px] sm:max-w-none truncate">{txn.donorName}</TableCell>
                    <TableCell className="hidden md:table-cell">
                      <div className="flex flex-col">
                        <span className="text-sm">{txn.campaign || 'N/A'}</span>
                        <span className="text-xs text-muted-foreground">{txn.fund || 'N/A'}</span>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">${parseFloat(txn.amount || 0).toFixed(2)}</TableCell>
                    <TableCell>
                      <StatusBadge status={txn.status} />
                    </TableCell>
                    <TableCell className="hidden lg:table-cell font-mono text-xs text-muted-foreground">
                      {txn.etapestryRef || '-'}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <span className="sr-only">Open menu</span>
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>Actions</DropdownMenuLabel>
                          <DropdownMenuItem>View Details</DropdownMenuItem>
                          <DropdownMenuItem>View in Givebutter <ExternalLink className="ml-auto h-3 w-3" /></DropdownMenuItem>
                          {txn.status === 'Error' && (
                            <DropdownMenuItem className="text-red-600">Retry Sync</DropdownMenuItem>
                          )}
                           {txn.status === 'Duplicate' && (
                            <DropdownMenuItem 
                              className="text-amber-600 font-medium"
                              onSelect={() => handleResolve(txn)}
                            >
                              Resolve Duplicate
                            </DropdownMenuItem>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            </div>
          </CardContent>
        </Card>

        <Dialog open={resolveDialogOpen} onOpenChange={setResolveDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Resolve Duplicate Donor</DialogTitle>
              <DialogDescription>
                We found a potential match in eTapestry. Please confirm how to proceed.
              </DialogDescription>
            </DialogHeader>
            
            {selectedTxn && (
              <div className="grid grid-cols-2 gap-6 py-4">
                <div className="space-y-4">
                  <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Incoming Data (Givebutter)</h3>
                  <div className="p-4 bg-muted/50 rounded-lg space-y-3">
                    <div>
                      <div className="text-xs text-muted-foreground">Name</div>
                      <div className="font-medium">{selectedTxn.donorName}</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Email</div>
                      <div className="font-medium">carol.w@example.com</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Phone</div>
                      <div className="font-medium">555-0123</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Address</div>
                      <div className="font-medium">123 Maple Ave, Springfield</div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold text-sm text-muted-foreground uppercase tracking-wider">Potential Match (eTapestry)</h3>
                  <div className="p-4 border-2 border-amber-200 bg-amber-50 rounded-lg space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="text-xs text-muted-foreground">Name</div>
                        <div className="font-medium">Carol Williams</div>
                      </div>
                      <Badge variant="outline" className="bg-amber-100 text-amber-700 border-amber-200">95% Match</Badge>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Email</div>
                      <div className="font-medium">cwilliams@oldemail.com</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Phone</div>
                      <div className="font-medium">555-0123</div>
                    </div>
                    <div>
                      <div className="text-xs text-muted-foreground">Account Ref</div>
                      <div className="font-mono text-xs">1003</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-4 pt-4 border-t">
              <Label>Resolution Action</Label>
              <RadioGroup defaultValue="link">
                <div className="flex items-center space-x-2 border p-3 rounded-md hover:bg-muted/50 transition-colors">
                  <RadioGroupItem value="link" id="r1" />
                  <Label htmlFor="r1" className="flex items-center gap-2 cursor-pointer flex-1">
                    <UserCheck className="w-4 h-4 text-green-600" />
                    <span>Link to existing account (Update info)</span>
                  </Label>
                </div>
                <div className="flex items-center space-x-2 border p-3 rounded-md hover:bg-muted/50 transition-colors">
                  <RadioGroupItem value="create" id="r2" />
                  <Label htmlFor="r2" className="flex items-center gap-2 cursor-pointer flex-1">
                    <UserPlus className="w-4 h-4 text-blue-600" />
                    <span>Create new account (Ignore match)</span>
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setResolveDialogOpen(false)}>Cancel</Button>
              <Button onClick={confirmResolution}>Confirm & Sync</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "Synced") return <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-none shadow-none">Synced</Badge>;
  if (status === "Pending") return <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-none shadow-none">Pending</Badge>;
  if (status === "Duplicate") return <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-none shadow-none">Duplicate</Badge>;
  if (status === "Error") return <Badge className="bg-red-100 text-red-700 hover:bg-red-100 border-none shadow-none">Error</Badge>;
  return <Badge variant="secondary">{status}</Badge>;
}

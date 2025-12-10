import { useState } from "react";
import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowRight, Plus, Trash2, Edit2, RefreshCw, Database, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

interface FieldMapping {
  id: string;
  sourceField: string;
  targetField: string;
  type: "direct" | "lookup" | "transform";
  category: "contact" | "gift" | "udf";
  transform?: string;
  lookupTable?: string;
}

const defaultMappings: FieldMapping[] = [
  { id: "1", sourceField: "first_name", targetField: "firstName", type: "direct", category: "contact" },
  { id: "2", sourceField: "last_name", targetField: "lastName", type: "direct", category: "contact" },
  { id: "3", sourceField: "email", targetField: "email", type: "direct", category: "contact" },
  { id: "4", sourceField: "phone", targetField: "phones", type: "transform", category: "contact", transform: "formatPhone" },
  { id: "5", sourceField: "amount", targetField: "amount", type: "direct", category: "gift" },
  { id: "6", sourceField: "campaign.name", targetField: "campaign", type: "lookup", category: "udf", lookupTable: "campaigns" },
  { id: "7", sourceField: "'Givebutter'", targetField: "Data Source (Account)", type: "direct", category: "udf" },
];

async function fetchMappings(): Promise<FieldMapping[]> {
  const response = await fetch("/api/field-mappings");
  if (!response.ok) {
    return defaultMappings;
  }
  const data = await response.json();
  return data.length > 0 ? data : defaultMappings;
}

async function createMapping(mapping: Omit<FieldMapping, "id">): Promise<FieldMapping> {
  const response = await fetch("/api/field-mappings", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(mapping),
  });
  if (!response.ok) {
    throw new Error("Failed to create mapping");
  }
  return response.json();
}

async function deleteMapping(id: string): Promise<void> {
  const response = await fetch(`/api/field-mappings/${id}`, {
    method: "DELETE",
  });
  if (!response.ok) {
    throw new Error("Failed to delete mapping");
  }
}

export default function FieldMapping() {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newMapping, setNewMapping] = useState<Omit<FieldMapping, "id">>({
    sourceField: "",
    targetField: "",
    type: "direct",
    category: "contact",
  });

  const queryClient = useQueryClient();

  const { data: mappings = defaultMappings, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["field-mappings"],
    queryFn: fetchMappings,
    staleTime: 60000,
  });

  const createMutation = useMutation({
    mutationFn: createMapping,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["field-mappings"] });
      setIsAddDialogOpen(false);
      setNewMapping({ sourceField: "", targetField: "", type: "direct", category: "contact" });
      toast.success("Mapping created successfully");
    },
    onError: (error: Error) => {
      toast.error(`Failed to create mapping: ${error.message}`);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteMapping,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["field-mappings"] });
      toast.success("Mapping deleted");
    },
    onError: (error: Error) => {
      toast.error(`Failed to delete: ${error.message}`);
    },
  });

  const handleAddMapping = () => {
    if (!newMapping.sourceField || !newMapping.targetField) {
      toast.error("Please fill in both source and target fields");
      return;
    }
    createMutation.mutate(newMapping);
  };

  const contactMappings = mappings.filter((m) => m.category === "contact");
  const giftMappings = mappings.filter((m) => m.category === "gift");
  const udfMappings = mappings.filter((m) => m.category === "udf");

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight" data-testid="page-title">Field Mapping</h1>
            <p className="text-sm md:text-base text-muted-foreground mt-1">Map Givebutter transaction data to eTapestry fields.</p>
          </div>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="sm" 
              className="gap-2"
              onClick={() => refetch()}
              disabled={isRefetching}
              data-testid="button-refresh-schema"
            >
              <RefreshCw className={`w-4 h-4 ${isRefetching ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh Schema</span>
              <span className="sm:hidden">Refresh</span>
            </Button>
            <Button 
              size="sm" 
              className="gap-2"
              onClick={() => setIsAddDialogOpen(true)}
              data-testid="button-add-mapping"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Add Mapping</span>
              <span className="sm:hidden">Add</span>
            </Button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <Tabs defaultValue="contact" className="space-y-4">
            <TabsList className="w-full sm:w-auto flex overflow-x-auto">
              <TabsTrigger value="contact" className="flex-1 sm:flex-none text-xs sm:text-sm" data-testid="tab-contact">Contact</TabsTrigger>
              <TabsTrigger value="gift" className="flex-1 sm:flex-none text-xs sm:text-sm" data-testid="tab-gift">Gift</TabsTrigger>
              <TabsTrigger value="udf" className="flex-1 sm:flex-none text-xs sm:text-sm" data-testid="tab-udf">Custom (UDFs)</TabsTrigger>
            </TabsList>

            <TabsContent value="contact" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Database className="w-5 h-5 text-blue-500" />
                    Contact Entity
                  </CardTitle>
                  <CardDescription>
                    Map donor profile information.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <MappingTable mappings={contactMappings} onDelete={(id) => deleteMutation.mutate(id)} />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="gift" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Database className="w-5 h-5 text-green-500" />
                    Gift Entity
                  </CardTitle>
                  <CardDescription>
                    Map transaction amounts, dates, and fund codes.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <MappingTable mappings={giftMappings} onDelete={(id) => deleteMutation.mutate(id)} />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="udf" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Database className="w-5 h-5 text-purple-500" />
                    User Defined Fields
                  </CardTitle>
                  <CardDescription>
                    Map custom data to your eTapestry UDFs.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <MappingTable mappings={udfMappings} onDelete={(id) => deleteMutation.mutate(id)} />
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        )}

        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Add Field Mapping</DialogTitle>
              <DialogDescription>
                Create a new mapping between Givebutter and eTapestry fields.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="sourceField">Givebutter Field</Label>
                <Input
                  id="sourceField"
                  placeholder="e.g., contact.phone"
                  value={newMapping.sourceField}
                  onChange={(e) => setNewMapping({ ...newMapping, sourceField: e.target.value })}
                  data-testid="input-source-field"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="targetField">eTapestry Field</Label>
                <Input
                  id="targetField"
                  placeholder="e.g., phones"
                  value={newMapping.targetField}
                  onChange={(e) => setNewMapping({ ...newMapping, targetField: e.target.value })}
                  data-testid="input-target-field"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="category">Category</Label>
                  <Select
                    value={newMapping.category}
                    onValueChange={(value: "contact" | "gift" | "udf") => setNewMapping({ ...newMapping, category: value })}
                  >
                    <SelectTrigger data-testid="select-category">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="contact">Contact</SelectItem>
                      <SelectItem value="gift">Gift</SelectItem>
                      <SelectItem value="udf">Custom (UDF)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="type">Mapping Type</Label>
                  <Select
                    value={newMapping.type}
                    onValueChange={(value: "direct" | "lookup" | "transform") => setNewMapping({ ...newMapping, type: value })}
                  >
                    <SelectTrigger data-testid="select-type">
                      <SelectValue placeholder="Select type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="direct">Direct Copy</SelectItem>
                      <SelectItem value="lookup">Lookup Table</SelectItem>
                      <SelectItem value="transform">Transform</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              {newMapping.type === "transform" && (
                <div className="grid gap-2">
                  <Label htmlFor="transform">Transform Function</Label>
                  <Input
                    id="transform"
                    placeholder="e.g., formatPhone"
                    value={newMapping.transform || ""}
                    onChange={(e) => setNewMapping({ ...newMapping, transform: e.target.value })}
                    data-testid="input-transform"
                  />
                </div>
              )}
              {newMapping.type === "lookup" && (
                <div className="grid gap-2">
                  <Label htmlFor="lookupTable">Lookup Table</Label>
                  <Select
                    value={newMapping.lookupTable || ""}
                    onValueChange={(value) => setNewMapping({ ...newMapping, lookupTable: value })}
                  >
                    <SelectTrigger data-testid="select-lookup-table">
                      <SelectValue placeholder="Select lookup table" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="campaigns">Campaigns</SelectItem>
                      <SelectItem value="funds">Funds</SelectItem>
                      <SelectItem value="udfs">UDFs</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)} data-testid="button-cancel">
                Cancel
              </Button>
              <Button 
                onClick={handleAddMapping} 
                disabled={createMutation.isPending}
                data-testid="button-save-mapping"
              >
                {createMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : null}
                Save Mapping
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}

function MappingTable({ 
  mappings, 
  onDelete 
}: { 
  mappings: FieldMapping[];
  onDelete: (id: string) => void;
}) {
  if (mappings.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        No mappings configured for this category.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto -mx-4 sm:mx-0">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="min-w-[150px] sm:w-[300px] whitespace-nowrap">Givebutter Field</TableHead>
            <TableHead className="w-[50px] hidden sm:table-cell"></TableHead>
            <TableHead className="min-w-[150px] sm:w-[300px] whitespace-nowrap">eTapestry Field</TableHead>
            <TableHead className="hidden md:table-cell whitespace-nowrap">Logic / Type</TableHead>
            <TableHead className="text-right whitespace-nowrap">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {mappings.map((mapping) => (
            <TableRow key={mapping.id} data-testid={`row-mapping-${mapping.id}`}>
              <TableCell>
                <div className="flex items-center gap-2 font-mono text-xs sm:text-sm bg-muted/50 p-1.5 rounded w-fit border max-w-[120px] sm:max-w-none truncate">
                  {mapping.sourceField}
                </div>
              </TableCell>
              <TableCell className="hidden sm:table-cell">
                <ArrowRight className="w-4 h-4 text-muted-foreground" />
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-2 font-mono text-xs sm:text-sm bg-blue-50 text-blue-700 p-1.5 rounded w-fit border border-blue-100 max-w-[120px] sm:max-w-none truncate">
                  {mapping.targetField}
                </div>
              </TableCell>
              <TableCell className="hidden md:table-cell">
                <div className="flex gap-2 flex-wrap">
                  <Badge variant="outline" className="font-normal bg-background text-xs">
                    {mapping.type}
                  </Badge>
                  {(mapping.transform || mapping.lookupTable) && (
                    <Badge variant="secondary" className="font-normal text-xs">
                      {mapping.transform || mapping.lookupTable}
                    </Badge>
                  )}
                </div>
              </TableCell>
              <TableCell className="text-right">
                <div className="flex justify-end gap-1">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    onClick={() => onDelete(mapping.id)}
                    data-testid={`button-delete-${mapping.id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

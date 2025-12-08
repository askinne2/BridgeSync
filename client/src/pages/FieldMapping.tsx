import { Layout } from "@/components/layout/Layout";
import { mockMappings } from "@/lib/mockData";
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
import { ArrowRight, Plus, Trash2, Edit2, RefreshCw, Database } from "lucide-react";

export default function FieldMapping() {
  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Field Mapping</h1>
            <p className="text-sm md:text-base text-muted-foreground mt-1">Map Givebutter transaction data to eTapestry fields.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="gap-2">
              <RefreshCw className="w-4 h-4" />
              <span className="hidden sm:inline">Refresh Schema</span>
              <span className="sm:hidden">Refresh</span>
            </Button>
            <Button size="sm" className="gap-2">
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">Add Mapping</span>
              <span className="sm:hidden">Add</span>
            </Button>
          </div>
        </div>

        <Tabs defaultValue="contact" className="space-y-4">
          <TabsList className="w-full sm:w-auto flex overflow-x-auto">
            <TabsTrigger value="contact" className="flex-1 sm:flex-none text-xs sm:text-sm">Contact</TabsTrigger>
            <TabsTrigger value="gift" className="flex-1 sm:flex-none text-xs sm:text-sm">Gift</TabsTrigger>
            <TabsTrigger value="udf" className="flex-1 sm:flex-none text-xs sm:text-sm">Custom (UDFs)</TabsTrigger>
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
                <MappingTable mappings={mockMappings.slice(0, 4)} />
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
                <MappingTable mappings={mockMappings.slice(4, 5)} />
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
                <MappingTable mappings={mockMappings.slice(5)} />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}

function MappingTable({ mappings }: { mappings: typeof mockMappings }) {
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
          <TableRow key={mapping.id}>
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
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <Edit2 className="w-4 h-4" />
                </Button>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:text-destructive">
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

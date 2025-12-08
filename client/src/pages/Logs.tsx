import { Layout } from "@/components/layout/Layout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { Filter, Search, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";

async function fetchLogs() {
  const response = await fetch('/api/logs?limit=50');
  if (!response.ok) throw new Error('Failed to fetch logs');
  return response.json();
}

export default function Logs() {
  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['logs'],
    queryFn: fetchLogs,
    refetchInterval: 10000, // Refresh every 10 seconds for live logs
  });
  return (
    <Layout>
      <div className="space-y-6 h-[calc(100vh-8rem)] flex flex-col">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between shrink-0">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Live Logs</h1>
            <p className="text-sm md:text-base text-muted-foreground mt-1">Real-time trace of synchronization events.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="gap-2">
              <Download className="w-4 h-4" />
              Export
            </Button>
          </div>
        </div>

        <Card className="flex-1 flex flex-col min-h-0 bg-zinc-950 border-zinc-800 shadow-2xl overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 sm:p-4 border-b border-zinc-800 bg-zinc-900/50">
            <div className="relative w-full sm:max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-zinc-500" />
              <Input
                type="search"
                placeholder="Filter logs..."
                className="pl-9 h-9 bg-zinc-900 border-zinc-700 text-zinc-300 focus:border-zinc-500 focus:ring-zinc-500"
              />
            </div>
            <div className="flex gap-2 flex-wrap sm:ml-auto">
               <Badge variant="outline" className="bg-zinc-900 text-zinc-400 border-zinc-700 hover:bg-zinc-800 cursor-pointer text-xs">
                 All
               </Badge>
               <Badge variant="outline" className="bg-zinc-900 text-green-400 border-zinc-700 hover:bg-zinc-800 cursor-pointer text-xs">
                 Success
               </Badge>
               <Badge variant="outline" className="bg-zinc-900 text-amber-400 border-zinc-700 hover:bg-zinc-800 cursor-pointer text-xs">
                 Warn
               </Badge>
               <Badge variant="outline" className="bg-zinc-900 text-red-400 border-zinc-700 hover:bg-zinc-800 cursor-pointer text-xs">
                 Error
               </Badge>
            </div>
          </div>
          
          <ScrollArea className="flex-1 bg-zinc-950 font-mono text-sm p-4">
            <div className="space-y-4">
              {isLoading ? (
                <div className="text-zinc-500 text-center py-8">Loading logs...</div>
              ) : logs.length === 0 ? (
                <div className="text-zinc-500 text-center py-8">No sync logs found. Configure API keys and trigger a sync to see activity.</div>
              ) : (
                logs.map((log: any) => (
                  <div key={log.id} className="group flex flex-col sm:flex-row gap-1 sm:gap-4 items-start hover:bg-zinc-900/50 p-2 rounded transition-colors -mx-2">
                    <div className="flex gap-2 sm:gap-4 items-center">
                      <div className="w-20 sm:w-28 shrink-0 text-zinc-500 text-xs">
                        {new Date(log.syncedAt).toLocaleTimeString()}
                      </div>
                      <div className="w-20 sm:w-24 shrink-0">
                         <span className={cn(
                           "text-xs font-bold uppercase tracking-wider",
                           log.status === 'success' && "text-green-500",
                           log.status === 'pending' && "text-blue-500",
                           log.status === 'duplicate' && "text-amber-500",
                           log.status === 'error' && "text-red-500",
                         )}>
                           [{log.status}]
                         </span>
                      </div>
                    </div>
                    <div className="flex-1 text-zinc-300 text-sm">
                      <p className="break-all">Transaction: {log.givebutterTxnId || 'N/A'}</p>
                      {log.donorEmail && (
                        <p className="text-zinc-500 mt-1 text-xs break-all">Donor: {log.donorEmail} • ${log.amount}</p>
                      )}
                      {log.errorMessage && (
                        <p className="text-red-400 mt-1 text-xs break-all">Error: {log.errorMessage}</p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </Card>
      </div>
    </Layout>
  );
}

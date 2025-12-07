import { Layout } from "@/components/layout/Layout";
import { mockLogs } from "@/lib/mockData";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { Filter, Search, Download } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Logs() {
  return (
    <Layout>
      <div className="space-y-6 h-[calc(100vh-8rem)] flex flex-col">
        <div className="flex items-center justify-between shrink-0">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Live Logs</h1>
            <p className="text-muted-foreground mt-1">Real-time trace of synchronization events.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="gap-2">
              <Download className="w-4 h-4" />
              Export
            </Button>
          </div>
        </div>

        <Card className="flex-1 flex flex-col min-h-0 bg-zinc-950 border-zinc-800 shadow-2xl overflow-hidden">
          <div className="flex items-center gap-4 p-4 border-b border-zinc-800 bg-zinc-900/50">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-zinc-500" />
              <Input
                type="search"
                placeholder="Filter logs..."
                className="pl-9 h-9 bg-zinc-900 border-zinc-700 text-zinc-300 focus:border-zinc-500 focus:ring-zinc-500"
              />
            </div>
            <div className="flex gap-2 ml-auto">
               <Badge variant="outline" className="bg-zinc-900 text-zinc-400 border-zinc-700 hover:bg-zinc-800 cursor-pointer">
                 All Levels
               </Badge>
               <Badge variant="outline" className="bg-zinc-900 text-green-400 border-zinc-700 hover:bg-zinc-800 cursor-pointer">
                 Success
               </Badge>
               <Badge variant="outline" className="bg-zinc-900 text-amber-400 border-zinc-700 hover:bg-zinc-800 cursor-pointer">
                 Warn
               </Badge>
               <Badge variant="outline" className="bg-zinc-900 text-red-400 border-zinc-700 hover:bg-zinc-800 cursor-pointer">
                 Error
               </Badge>
            </div>
          </div>
          
          <ScrollArea className="flex-1 bg-zinc-950 font-mono text-sm p-4">
            <div className="space-y-4">
              {mockLogs.map((log) => (
                <div key={log.id} className="group flex gap-4 items-start hover:bg-zinc-900/50 p-2 rounded transition-colors -mx-2">
                  <div className="w-32 shrink-0 text-zinc-500 text-xs mt-0.5">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </div>
                  <div className="w-24 shrink-0">
                     <span className={cn(
                       "text-xs font-bold uppercase tracking-wider",
                       log.level === 'success' && "text-green-500",
                       log.level === 'info' && "text-blue-500",
                       log.level === 'warn' && "text-amber-500",
                       log.level === 'error' && "text-red-500",
                     )}>
                       [{log.level}]
                     </span>
                  </div>
                  <div className="w-24 shrink-0 text-zinc-400 text-xs mt-0.5">
                    {log.source}
                  </div>
                  <div className="flex-1 text-zinc-300">
                    <p>{log.message}</p>
                    {log.details && (
                      <p className="text-zinc-500 mt-1 text-xs">{log.details}</p>
                    )}
                  </div>
                </div>
              ))}
              
              {/* Filler logs for visual volume */}
              {Array.from({ length: 10 }).map((_, i) => (
                 <div key={`old-${i}`} className="group flex gap-4 items-start opacity-50 p-2 -mx-2">
                  <div className="w-32 shrink-0 text-zinc-600 text-xs">
                    09:00:{10 + i} AM
                  </div>
                  <div className="w-24 shrink-0">
                     <span className="text-xs font-bold uppercase tracking-wider text-zinc-600">
                       [INFO]
                     </span>
                  </div>
                  <div className="w-24 shrink-0 text-zinc-600 text-xs">
                    System
                  </div>
                  <div className="flex-1 text-zinc-600">
                    <p>Keep-alive poll successful.</p>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </Card>
      </div>
    </Layout>
  );
}

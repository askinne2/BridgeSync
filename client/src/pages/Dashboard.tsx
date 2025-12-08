import { Layout } from "@/components/layout/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ArrowUpRight, CheckCircle2, Clock, AlertTriangle, RefreshCw, Server } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

async function fetchStats() {
  const response = await fetch('/api/stats');
  if (!response.ok) throw new Error('Failed to fetch stats');
  return response.json();
}

async function triggerManualSync() {
  const response = await fetch('/api/sync/manual', { method: 'POST' });
  if (!response.ok) throw new Error('Failed to trigger sync');
  return response.json();
}

export default function Dashboard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: stats, isLoading } = useQuery({
    queryKey: ['stats'],
    queryFn: fetchStats,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const syncMutation = useMutation({
    mutationFn: triggerManualSync,
    onSuccess: (data) => {
      toast({
        title: "Sync completed",
        description: `Synced ${data.success} transactions, ${data.failed} failed, ${data.skipped} skipped.`,
      });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Sync failed",
        description: "Failed to trigger manual sync. Check your API keys.",
      });
    },
  });
  return (
    <Layout>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-foreground">Dashboard</h1>
          <p className="text-sm md:text-base text-muted-foreground mt-1">Overview of Givebutter to eTapestry synchronization.</p>
        </div>
        <div className="flex gap-2 sm:gap-3">
          <Button 
            variant="outline" 
            className="gap-2 flex-1 sm:flex-none"
            size="sm"
            onClick={() => syncMutation.mutate()}
            disabled={syncMutation.isPending}
          >
            <RefreshCw className={`w-4 h-4 ${syncMutation.isPending ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">{syncMutation.isPending ? 'Syncing...' : 'Sync Now'}</span>
            <span className="sm:hidden">{syncMutation.isPending ? '...' : 'Sync'}</span>
          </Button>
          <Button className="gap-2 flex-1 sm:flex-none" size="sm" onClick={() => window.location.href = '/config'}>
            <Server className="w-4 h-4" />
            <span className="hidden sm:inline">Configure Bridge</span>
            <span className="sm:hidden">Config</span>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? '-' : stats?.today || 0}</div>
            <p className="text-xs text-muted-foreground">
              Synced today
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">This Week</CardTitle>
            <Clock className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? '-' : stats?.week || 0}</div>
            <p className="text-xs text-muted-foreground">
              Synced this week
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">All Time</CardTitle>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{isLoading ? '-' : stats?.total || 0}</div>
            <p className="text-xs text-muted-foreground">
              Total synced
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">API Usage</CardTitle>
            <ActivityIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">N/A</div>
            <p className="text-xs text-muted-foreground mt-2">
              Configure API keys to track usage
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>
              Latest webhook events and synchronization status.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-8">
              {isLoading ? (
                <div className="text-center text-muted-foreground py-8">Loading recent activity...</div>
              ) : !stats?.recent || stats.recent.length === 0 ? (
                <div className="text-center text-muted-foreground py-8">No recent syncs. Configure API keys and trigger a manual sync to get started.</div>
              ) : (
                stats.recent.slice(0, 5).map((item: any, i: number) => (
                  <div key={i} className="flex items-center">
                    <div className="space-y-1">
                      <p className="text-sm font-medium leading-none">{item.email || 'Unknown donor'}</p>
                      <p className="text-xs text-muted-foreground">{new Date(item.syncedAt).toLocaleString()}</p>
                    </div>
                    <div className="ml-auto font-medium">${item.amount.toFixed(2)}</div>
                    <div className="ml-4">
                      <StatusBadge status={item.status} />
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
        
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>System Health</CardTitle>
            <CardDescription>
              Connection status to external APIs.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-2.5 w-2.5 rounded-full bg-green-500 animate-pulse" />
                <span className="font-medium">Givebutter Webhooks</span>
              </div>
              <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">Active</Badge>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-2.5 w-2.5 rounded-full bg-green-500" />
                <span className="font-medium">eTapestry API</span>
              </div>
              <Badge variant="outline" className="text-green-600 border-green-200 bg-green-50">Connected</Badge>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-2.5 w-2.5 rounded-full bg-blue-500" />
                <span className="font-medium">Job Queue</span>
              </div>
              <span className="text-sm text-muted-foreground">Idle</span>
            </div>

            <div className="pt-4 border-t">
              <h4 className="text-sm font-medium mb-3">Sync Configuration</h4>
              <div className="text-sm space-y-2 text-muted-foreground">
                <div className="flex justify-between">
                  <span>Polling Interval</span>
                  <span className="font-mono text-foreground">60 min</span>
                </div>
                <div className="flex justify-between">
                  <span>Last Full Sync</span>
                  <span className="font-mono text-foreground">Today, 09:00 AM</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "Success") return <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-none shadow-none">Success</Badge>;
  if (status === "Pending") return <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-none shadow-none">Pending</Badge>;
  if (status === "Duplicate") return <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-none shadow-none">Duplicate</Badge>;
  return <Badge variant="secondary">{status}</Badge>;
}

function ActivityIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
    </svg>
  )
}

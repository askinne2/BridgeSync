import { Layout } from "@/components/layout/Layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ArrowUpRight, CheckCircle2, Clock, AlertTriangle, RefreshCw, Server } from "lucide-react";

export default function Dashboard() {
  return (
    <Layout>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Overview of Givebutter to eTapestry synchronization.</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" className="gap-2">
            <RefreshCw className="w-4 h-4" />
            Sync Now
          </Button>
          <Button className="gap-2">
            <Server className="w-4 h-4" />
            Configure Bridge
          </Button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Synced</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$124,592</div>
            <p className="text-xs text-muted-foreground">
              +20.1% from last month
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Sync</CardTitle>
            <Clock className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">12</div>
            <p className="text-xs text-muted-foreground">
              Transactions queued
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Duplicates Found</CardTitle>
            <AlertTriangle className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">3</div>
            <p className="text-xs text-muted-foreground">
              Requires manual review
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">API Usage</CardTitle>
            <ActivityIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">84%</div>
            <Progress value={84} className="h-2 mt-2" />
            <p className="text-xs text-muted-foreground mt-2">
              842 / 1000 requests this hour
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>
              Latest webhook events and synchronization status.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-8">
              {[
                { name: "Alice Johnson", amount: "$50.00", status: "Success", time: "2 mins ago", type: "Donation" },
                { name: "Bob Smith", amount: "$100.00", status: "Success", time: "15 mins ago", type: "Donation" },
                { name: "Carol Williams", amount: "$25.00", status: "Duplicate", time: "1 hour ago", type: "Pledge" },
                { name: "David Brown", amount: "$500.00", status: "Success", time: "2 hours ago", type: "Donation" },
                { name: "Eve Davis", amount: "$75.00", status: "Pending", time: "3 hours ago", type: "Recurring" },
              ].map((item, i) => (
                <div key={i} className="flex items-center">
                  <div className="space-y-1">
                    <p className="text-sm font-medium leading-none">{item.name}</p>
                    <p className="text-xs text-muted-foreground">{item.type} • {item.time}</p>
                  </div>
                  <div className="ml-auto font-medium">{item.amount}</div>
                  <div className="ml-4">
                    <StatusBadge status={item.status} />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        
        <Card className="col-span-3">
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

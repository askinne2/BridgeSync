import { Layout } from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { AlertCircle, Check, Key } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";

export default function Configuration() {
  const { toast } = useToast();

  const handleSave = () => {
    toast({
      title: "Settings saved",
      description: "Configuration has been updated successfully.",
    });
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight">Configuration</h1>
          <p className="text-sm md:text-base text-muted-foreground mt-1">Manage API keys and connection settings.</p>
        </div>

        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <div className="p-2 bg-blue-100 rounded-md text-blue-700">
                  <Key className="w-5 h-5" />
                </div>
                eTapestry Connection
              </CardTitle>
              <CardDescription>
                Configure the connection to your Blackbaud eTapestry database.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="etap-key">API Key</Label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input id="etap-key" type="password" value="************************" readOnly className="font-mono bg-muted/50 text-sm" />
                  <Button variant="outline" size="sm" className="shrink-0">Update</Button>
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="etap-db">Database Ref (Optional)</Label>
                <Input id="etap-db" placeholder="e.g. MyOrg" defaultValue="NonProfitDemo" className="text-sm" />
              </div>
              
              <Alert className="bg-green-50 border-green-200 text-green-800">
                <Check className="h-4 w-4 text-green-600" />
                <AlertTitle>Connected</AlertTitle>
                <AlertDescription>
                  Successfully authenticated with eTapestry. Rate limit: 842/1000 remaining.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <div className="p-2 bg-yellow-100 rounded-md text-yellow-700">
                  <Key className="w-5 h-5" />
                </div>
                Givebutter Connection
              </CardTitle>
              <CardDescription>
                Set up webhook signing secrets and API access.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
               <div className="grid gap-2">
                <Label htmlFor="gb-key">API Key (Read Only)</Label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input id="gb-key" type="password" value="sk_live_****************" readOnly className="font-mono bg-muted/50 text-sm" />
                  <Button variant="outline" size="sm" className="shrink-0">Update</Button>
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="gb-webhook">Webhook Signing Secret</Label>
                <Input id="gb-webhook" type="password" value="whsec_****************" className="text-sm" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Sync Settings</CardTitle>
              <CardDescription>
                Control how and when data is synchronized.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between space-x-2">
                <div className="space-y-0.5">
                  <Label className="text-base">Real-time Webhooks</Label>
                  <p className="text-sm text-muted-foreground">
                    Process transactions immediately when they occur.
                  </p>
                </div>
                <Switch checked={true} />
              </div>
              <Separator />
              <div className="flex items-center justify-between space-x-2">
                <div className="space-y-0.5">
                  <Label className="text-base">Hourly Backup Sync</Label>
                  <p className="text-sm text-muted-foreground">
                    Poll for missed transactions every hour.
                  </p>
                </div>
                <Switch checked={true} />
              </div>
              <Separator />
               <div className="flex items-center justify-between space-x-2">
                <div className="space-y-0.5">
                  <Label className="text-base">Duplicate Detection</Label>
                  <p className="text-sm text-muted-foreground">
                    Automatically flag potential duplicates for manual review.
                  </p>
                </div>
                <Switch checked={true} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <div className="p-2 bg-red-100 rounded-md text-red-700">
                  <AlertCircle className="w-5 h-5" />
                </div>
                Error Alerts
              </CardTitle>
              <CardDescription>
                Configure how you want to be notified of synchronization failures.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="alert-email">Alert Email Address</Label>
                <div className="flex gap-2">
                  <Input id="alert-email" placeholder="admin@nonprofit.org" defaultValue="andrew@hispanicalliancesc.org" />
                </div>
                <p className="text-sm text-muted-foreground">
                  We'll send an email if 5+ consecutive sync errors occur.
                </p>
              </div>
            </CardContent>
            <CardFooter className="bg-muted/50 px-6 py-4">
              <Button onClick={handleSave}>Save Settings</Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </Layout>
  );
}

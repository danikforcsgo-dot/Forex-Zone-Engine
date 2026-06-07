import { useState } from "react";
import { useListAlerts, useCreateAlert, useUpdateAlert, useDeleteAlert } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Bell, BellOff, Plus, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const ALERT_TYPES = ["price_reach", "zone_entry", "bias_change", "signal_trigger"] as const;

function AlertTypeBadge({ type }: { type: string }) {
  const map: Record<string, string> = {
    price_reach: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    zone_entry: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    bias_change: "bg-purple-500/20 text-purple-400 border-purple-500/30",
    signal_trigger: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  };
  return <Badge className={`text-xs ${map[type] ?? ""}`}>{type.replace(/_/g, " ")}</Badge>;
}

export function Alerts() {
  const { data: alerts, isLoading, refetch } = useListAlerts({}, { query: { refetchInterval: 30000 } });
  const createAlert = useCreateAlert();
  const updateAlert = useUpdateAlert();
  const deleteAlert = useDeleteAlert();
  const { toast } = useToast();

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ symbol: "EURUSD", alertType: "price_reach" as typeof ALERT_TYPES[number], price: "", message: "" });

  function handleCreate() {
    if (!form.message) return;
    createAlert.mutate(
      {
        data: {
          symbol: form.symbol,
          alertType: form.alertType,
          price: form.price ? Number(form.price) : undefined,
          message: form.message,
        },
      },
      {
        onSuccess: () => {
          toast({ title: "Alert created" });
          setShowForm(false);
          setForm({ symbol: "EURUSD", alertType: "price_reach", price: "", message: "" });
          refetch();
        },
        onError: () => toast({ title: "Failed to create alert", variant: "destructive" }),
      }
    );
  }

  function handleToggle(id: number, isActive: boolean) {
    updateAlert.mutate(
      { id, data: { isActive: !isActive } },
      { onSuccess: () => refetch() }
    );
  }

  function handleDelete(id: number) {
    deleteAlert.mutate(
      { id },
      {
        onSuccess: () => { toast({ title: "Alert deleted" }); refetch(); },
        onError: () => toast({ title: "Failed to delete", variant: "destructive" }),
      }
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold font-mono">Alerts</h2>
        <Button size="sm" className="gap-2 text-xs" onClick={() => setShowForm(!showForm)}>
          <Plus className="h-3 w-3" /> New Alert
        </Button>
      </div>

      {/* Create Form */}
      {showForm && (
        <Card className="bg-card border-primary/30">
          <CardContent className="p-4 space-y-3">
            <p className="text-sm font-semibold font-mono">Create Alert</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Symbol</label>
                <Input value={form.symbol} onChange={e => setForm(f => ({ ...f, symbol: e.target.value }))}
                  placeholder="EURUSD" className="h-8 text-xs font-mono" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Type</label>
                <select value={form.alertType} onChange={e => setForm(f => ({ ...f, alertType: e.target.value as typeof ALERT_TYPES[number] }))}
                  className="w-full h-8 text-xs bg-background border border-border rounded px-2 text-foreground">
                  {ALERT_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, " ")}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Price (optional)</label>
                <Input value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))}
                  placeholder="1.08500" className="h-8 text-xs font-mono" type="number" step="0.00001" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground mb-1 block">Message</label>
                <Input value={form.message} onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
                  placeholder="Alert message..." className="h-8 text-xs" />
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={handleCreate} disabled={createAlert.isPending} className="text-xs h-7">Create</Button>
              <Button size="sm" variant="outline" onClick={() => setShowForm(false)} className="text-xs h-7">Cancel</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Alerts List */}
      {isLoading ? (
        <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}</div>
      ) : (
        <div className="space-y-3">
          {alerts?.map((alert) => (
            <Card key={alert.id} className={`bg-card border-border transition-opacity ${alert.isActive ? "" : "opacity-60"}`}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className={`mt-0.5 ${alert.isActive ? "text-primary" : "text-muted-foreground"}`}>
                      {alert.isActive ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono font-bold text-sm">{alert.symbol}</span>
                        <AlertTypeBadge type={alert.alertType} />
                        {alert.price && (
                          <span className="text-xs font-mono text-muted-foreground">@ {alert.price}</span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{alert.message}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">{alert.isActive ? "Active" : "Paused"}</span>
                      <Switch
                        checked={!!alert.isActive}
                        onCheckedChange={() => handleToggle(alert.id, !!alert.isActive)}
                      />
                    </div>
                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-muted-foreground hover:text-red-400"
                      onClick={() => handleDelete(alert.id)}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          {alerts?.length === 0 && (
            <div className="text-center py-16 text-muted-foreground">
              <Bell className="h-12 w-12 mx-auto mb-3 opacity-30" />
              <p>No alerts configured</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import { useState } from "react";
import { useCreateJournalEntry } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useToast } from "@/hooks/use-toast";

const PAIRS = ["EURUSD", "GBPUSD", "USDJPY", "USDCHF", "AUDUSD", "NZDUSD", "USDCAD"];
const SESSIONS = ["london", "newyork", "tokyo", "sydney"];

export function JournalNew() {
  const [, navigate] = useLocation();
  const createEntry = useCreateJournalEntry();
  const { toast } = useToast();

  const [form, setForm] = useState({
    symbol: "EURUSD",
    direction: "buy" as "buy" | "sell",
    entry: "",
    exit: "",
    stopLoss: "",
    takeProfit: "",
    session: "london",
    result: "win" as "win" | "loss" | "breakeven",
    pnlPips: "",
    pnlPercent: "",
    rrActual: "",
    rrPlanned: "",
    notes: "",
    tags: "",
  });

  function update(key: string, value: string) {
    setForm(f => ({ ...f, [key]: value }));
  }

  function handleSubmit() {
    if (!form.entry || !form.stopLoss) {
      toast({ title: "Please fill in required fields (entry, stop loss)", variant: "destructive" });
      return;
    }
    createEntry.mutate(
      {
        symbol: form.symbol,
        direction: form.direction,
        entry: Number(form.entry),
        exit: form.exit ? Number(form.exit) : undefined,
        stopLoss: Number(form.stopLoss),
        takeProfit: form.takeProfit ? Number(form.takeProfit) : undefined,
        session: form.session,
        result: form.result,
        pnlPips: form.pnlPips ? Number(form.pnlPips) : undefined,
        pnlPercent: form.pnlPercent ? Number(form.pnlPercent) : undefined,
        rrActual: form.rrActual ? Number(form.rrActual) : undefined,
        rrPlanned: form.rrPlanned ? Number(form.rrPlanned) : undefined,
        notes: form.notes || undefined,
        tags: form.tags ? form.tags.split(",").map(t => t.trim()).filter(Boolean) : [],
        openedAt: new Date().toISOString(),
      },
      {
        onSuccess: () => {
          toast({ title: "Journal entry saved" });
          navigate("/journal");
        },
        onError: () => toast({ title: "Failed to save entry", variant: "destructive" }),
      }
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-2xl">
      <div className="flex items-center gap-3">
        <Link href="/journal">
          <Button size="sm" variant="ghost" className="h-8 w-8 p-0"><ArrowLeft className="h-4 w-4" /></Button>
        </Link>
        <h2 className="text-2xl font-bold font-mono">New Journal Entry</h2>
      </div>

      <Card className="bg-card border-border">
        <CardHeader><CardTitle className="text-sm font-mono">Trade Details</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Symbol *</label>
              <select value={form.symbol} onChange={e => update("symbol", e.target.value)}
                className="w-full h-9 text-sm bg-background border border-border rounded px-3 text-foreground">
                {PAIRS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Direction *</label>
              <select value={form.direction} onChange={e => update("direction", e.target.value)}
                className="w-full h-9 text-sm bg-background border border-border rounded px-3 text-foreground">
                <option value="buy">Buy</option>
                <option value="sell">Sell</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Entry *</label>
              <Input value={form.entry} onChange={e => update("entry", e.target.value)} placeholder="1.08500" className="h-9 text-sm font-mono" type="number" step="0.00001" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Exit</label>
              <Input value={form.exit} onChange={e => update("exit", e.target.value)} placeholder="1.09200" className="h-9 text-sm font-mono" type="number" step="0.00001" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Stop Loss *</label>
              <Input value={form.stopLoss} onChange={e => update("stopLoss", e.target.value)} placeholder="1.08100" className="h-9 text-sm font-mono" type="number" step="0.00001" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Session</label>
              <select value={form.session} onChange={e => update("session", e.target.value)}
                className="w-full h-9 text-sm bg-background border border-border rounded px-3 text-foreground capitalize">
                {SESSIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Result</label>
              <select value={form.result} onChange={e => update("result", e.target.value)}
                className="w-full h-9 text-sm bg-background border border-border rounded px-3 text-foreground">
                <option value="win">Win</option>
                <option value="loss">Loss</option>
                <option value="breakeven">Breakeven</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">P&L Pips</label>
              <Input value={form.pnlPips} onChange={e => update("pnlPips", e.target.value)} placeholder="75" className="h-9 text-sm font-mono" type="number" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">P&L %</label>
              <Input value={form.pnlPercent} onChange={e => update("pnlPercent", e.target.value)} placeholder="0.75" className="h-9 text-sm font-mono" type="number" step="0.01" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Actual RR</label>
              <Input value={form.rrActual} onChange={e => update("rrActual", e.target.value)} placeholder="2.1" className="h-9 text-sm font-mono" type="number" step="0.1" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Planned RR</label>
              <Input value={form.rrPlanned} onChange={e => update("rrPlanned", e.target.value)} placeholder="2.5" className="h-9 text-sm font-mono" type="number" step="0.1" />
            </div>
          </div>

          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Notes</label>
            <Textarea value={form.notes} onChange={e => update("notes", e.target.value)}
              placeholder="Trade notes, analysis, lessons learned..." className="text-sm resize-none" rows={4} />
          </div>

          <div>
            <label className="text-xs text-muted-foreground mb-1 block">Tags (comma-separated)</label>
            <Input value={form.tags} onChange={e => update("tags", e.target.value)}
              placeholder="zone-entry, kill-zone, H4" className="h-9 text-sm" />
          </div>

          <div className="flex gap-3 pt-2">
            <Button onClick={handleSubmit} disabled={createEntry.isPending}>
              {createEntry.isPending ? "Saving..." : "Save Entry"}
            </Button>
            <Link href="/journal">
              <Button variant="outline">Cancel</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

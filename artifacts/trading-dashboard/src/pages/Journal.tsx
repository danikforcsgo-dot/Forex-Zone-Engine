import { useListJournalEntries, useGetJournalStats, useDeleteJournalEntry } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Plus, Trash2, TrendingUp, TrendingDown } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

function ResultBadge({ result }: { result?: string | null }) {
  if (result === "win") return <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-xs">WIN</Badge>;
  if (result === "loss") return <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-xs">LOSS</Badge>;
  return <Badge className="bg-zinc-500/20 text-zinc-400 border-zinc-500/30 text-xs">B/E</Badge>;
}

export function Journal() {
  const { data: entries, isLoading, refetch } = useListJournalEntries({}, { query: { refetchInterval: 60000 } });
  const { data: stats } = useGetJournalStats({ query: { refetchInterval: 60000 } });
  const deleteEntry = useDeleteJournalEntry();
  const { toast } = useToast();

  function handleDelete(id: number) {
    if (!confirm("Delete this journal entry?")) return;
    deleteEntry.mutate({ id }, {
      onSuccess: () => { toast({ title: "Entry deleted" }); refetch(); },
      onError: () => toast({ title: "Failed to delete", variant: "destructive" }),
    });
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold font-mono">Journal</h2>
        <Link href="/journal/new">
          <Button size="sm" className="gap-2 text-xs"><Plus className="h-3 w-3" /> New Entry</Button>
        </Link>
      </div>

      {/* Stats Bar */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <p className="text-xl font-bold font-mono text-emerald-400">{stats.winRate?.toFixed(0)}%</p>
              <p className="text-xs text-muted-foreground">Win Rate</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <p className="text-xl font-bold font-mono">{stats.totalTrades}</p>
              <p className="text-xs text-muted-foreground">Trades</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <p className="text-xl font-bold font-mono text-emerald-400">{stats.wins}</p>
              <p className="text-xs text-muted-foreground">Wins</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <p className="text-xl font-bold font-mono text-red-400">{stats.losses}</p>
              <p className="text-xs text-muted-foreground">Losses</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <p className="text-xl font-bold font-mono">{stats.totalPnlPips} pips</p>
              <p className="text-xs text-muted-foreground">Total P&L</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-3 text-center">
              <p className="text-xl font-bold font-mono">{Number(stats.avgRR).toFixed(2)}</p>
              <p className="text-xs text-muted-foreground">Avg RR</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Session Breakdown */}
      {stats?.sessionBreakdown && (
        <Card className="bg-card border-border">
          <CardHeader className="pb-2"><CardTitle className="text-sm font-mono">Performance by Session</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {Object.entries(stats.sessionBreakdown as Record<string, { wins: number; losses: number; winRate: number }>).map(([session, data]) => (
                <div key={session} className="bg-secondary/30 rounded-lg p-3 text-center">
                  <p className="text-sm font-semibold capitalize">{session}</p>
                  <p className={`text-lg font-mono font-bold ${data.winRate >= 60 ? "text-emerald-400" : "text-red-400"}`}>{data.winRate?.toFixed(0)}%</p>
                  <p className="text-xs text-muted-foreground">{data.wins}W / {data.losses}L</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Entries */}
      {isLoading ? (
        <div className="space-y-3">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}</div>
      ) : (
        <div className="space-y-3">
          {entries?.map((entry) => {
            const decimals = entry.symbol === "USDJPY" ? 3 : 5;
            const pnlPos = (entry.pnlPips ?? 0) >= 0;
            return (
              <Card key={entry.id} className="bg-card border-border hover:border-primary/20 transition-all">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <div>
                        {entry.result && <ResultBadge result={entry.result} />}
                        <p className="font-mono font-bold text-base mt-1">{entry.symbol}</p>
                        <p className="text-xs text-muted-foreground capitalize">{entry.direction} · {entry.session}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-6 flex-1 justify-end">
                      <div className="grid grid-cols-3 gap-4 text-xs">
                        <div>
                          <p className="text-muted-foreground">Entry</p>
                          <p className="font-mono">{(entry.entry ?? 0).toFixed(decimals)}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Exit</p>
                          <p className="font-mono">{(entry.exit ?? 0).toFixed(decimals)}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">RR</p>
                          <p className="font-mono">{entry.rrActual?.toFixed(2)} / {entry.rrPlanned?.toFixed(2)}</p>
                        </div>
                      </div>

                      <div className="text-right border-l border-border pl-4">
                        <div className={`flex items-center gap-1 ${pnlPos ? "text-emerald-400" : "text-red-400"}`}>
                          {pnlPos ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                          <span className="text-lg font-mono font-bold">{pnlPos ? "+" : ""}{entry.pnlPips}</span>
                        </div>
                        <p className="text-xs text-muted-foreground">pips</p>
                      </div>

                      <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-muted-foreground hover:text-red-400"
                        onClick={() => handleDelete(entry.id)}>
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>

                  {entry.notes && (
                    <p className="text-xs text-muted-foreground mt-3 pt-3 border-t border-border line-clamp-2">{entry.notes}</p>
                  )}

                  {Array.isArray(entry.tags) && entry.tags.length > 0 && (
                    <div className="flex gap-1 mt-2 flex-wrap">
                      {(entry.tags as string[]).map((tag: string) => (
                        <span key={tag} className="text-xs bg-secondary px-1.5 py-0.5 rounded text-muted-foreground">{tag}</span>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

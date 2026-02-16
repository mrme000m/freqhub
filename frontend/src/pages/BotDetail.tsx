/*
 * FreqHub - Multi-bot dashboard for Freqtrade
 * Copyright (C) 2025 - 2026  FreqHub Contributors
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2, Play, Square, Pause, RotateCcw } from 'lucide-react';

import { Alert } from '../components/ui/Alert.js';
import { Button } from '../components/ui/Button.js';
import { EmptyState } from '../components/ui/EmptyState.js';
import { PageHeader } from '../components/ui/PageHeader.js';
import { Spinner } from '../components/ui/Spinner.js';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card.js';
import { BotCommandChat } from '../components/BotCommandChat.js';
import { botApi, proxyApi } from '../services/api/endpoints.js';
import { appLogger } from '../utils/logger.js';
import { useAuth } from '../contexts/useAuth.js';
import { useToast } from '../contexts/useToast.js';
import type { Bot } from '../types/bot.js';
import type { Trade } from '../types/trade.js';
import type { BalanceResponse } from '../types/balance.js';

interface BotStatus {
  state?: string;
  dry_run?: boolean;
  strategy?: string;
  stake_currency?: string;
}

interface ShowConfigResponse {
  state?: string;
  dry_run?: boolean;
  strategy?: string;
  stake_currency?: string;
  [key: string]: unknown;
}

export function BotDetail() {
  const { user } = useAuth();
  const { toast } = useToast();
  const { id } = useParams<{ id: string }>();
  const [bot, setBot] = useState<Bot | null>(null);
  const [status, setStatus] = useState<BotStatus | null>(null);
  const [openTrades, setOpenTrades] = useState<Trade[]>([]);
  const [closedTrades, setClosedTrades] = useState<Trade[]>([]);
  const [balance, setBalance] = useState<BalanceResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    const loadBot = async () => {
      try {
        setIsLoading(true);
        const botData = await botApi.getById(id);
        setBot(botData);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load bot');
      } finally {
        setIsLoading(false);
      }
    };

    loadBot();
  }, [id]);

  // Helper to normalize Freqtrade states (e.g., "running" to "RUNNING")
  const normalizeState = (state?: string | null) => {
    return state ? state.toUpperCase() : undefined;
  };

  const loadData = useCallback(async () => {
    if (!id) return;

    try {
      // Load bot config/state (this gives us strategy, stake_currency, etc.)
      try {
        const configData = (await proxyApi.get(id, 'api/v1/show_config')) as ShowConfigResponse;
        if (configData) {
          setStatus({
            state: configData.state || 'unknown',
            dry_run: configData.dry_run || false,
            strategy: configData.strategy || 'Unknown',
            stake_currency: configData.stake_currency || 'Unknown',
          });
        }
      } catch (err) {
        appLogger.error('Failed to load config:', err);
        setStatus(null);
      }

      // Load open trades
      try {
        const tradesData = (await proxyApi.get(id, 'api/v1/status')) as Trade[];
        const open = tradesData.filter((t) => t.is_open);
        const closed = tradesData.filter((t) => !t.is_open);
        setOpenTrades(open);
        setClosedTrades(closed.slice(0, 100)); // Last 100 closed trades
      } catch (err) {
        appLogger.error('Failed to load trades:', err);
        setOpenTrades([]);
        setClosedTrades([]);
      }

      // Load balance
      try {
        const balanceData = (await proxyApi.get(id, 'api/v1/balance')) as BalanceResponse;
        setBalance(balanceData);
      } catch (err) {
        appLogger.error('Failed to load balance:', err);
        setBalance(null);
      }
    } catch (err) {
      appLogger.error('Failed to load data:', err);
    }
  }, [id]);

  const handleControl = async (action: 'start' | 'stop' | 'pause' | 'reload_config') => {
    if (!id) return;

    setActionLoading(action);
    try {
      await proxyApi.post(id, `api/v1/${action}`);
      // Reload config after action to get updated state
      setTimeout(() => {
        loadData();
      }, 1500);
    } catch (err) {
      appLogger.error(`Failed to ${action} bot:`, err);
      toast({
        variant: 'destructive',
        title: 'Bot action failed',
        message: err instanceof Error ? err.message : `Failed to ${action} bot`,
      });
    } finally {
      setActionLoading(null);
    }
  };

  useEffect(() => {
    if (!id || !bot) return;

    loadData();
    // Refresh every 10 seconds (reduced from 5 to avoid overwhelming the API)
    const interval = setInterval(loadData, 10000);
    return () => clearInterval(interval);
  }, [id, bot, loadData]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-10">
        <Spinner />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Bot"
          description="Unable to load bot details"
          actions={
            <Link to="/bots">
              <Button variant="secondary" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                Back to bots
              </Button>
            </Link>
          }
        />
        <Alert variant="destructive" title="Error">
          {error}
        </Alert>
      </div>
    );
  }

  if (!bot) {
    return (
      <div className="space-y-4">
        <PageHeader
          title="Bot"
          description="Bot not found"
          actions={
            <Link to="/bots">
              <Button variant="secondary" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                Back to bots
              </Button>
            </Link>
          }
        />
        <EmptyState title="Bot not found" description="The bot may have been deleted or you may not have access." />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title={bot.name}
        description={
          <div className="flex items-center gap-3 mt-1">
            <span className="text-sm text-muted-foreground font-mono">{bot.id}</span>
            {bot.isEnabled ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-green-500/10 px-2.5 py-0.5 text-xs font-medium text-green-500">
                <span className="h-1.5 w-1.5 rounded-full bg-green-500"></span>
                Enabled
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-red-500/10 px-2.5 py-0.5 text-xs font-medium text-red-500">
                <span className="h-1.5 w-1.5 rounded-full bg-red-500"></span>
                Disabled
              </span>
            )}
            {status?.dry_run !== undefined && (
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                status.dry_run 
                  ? 'bg-yellow-500/10 text-yellow-500' 
                  : 'bg-blue-500/10 text-blue-500'
              }`}>
                {status.dry_run ? '🔶 Dry Run' : '💰 Live Trading'}
              </span>
            )}
          </div>
        }
        actions={
          <Link to="/bots">
            <Button variant="secondary" leftIcon={<ArrowLeft className="h-4 w-4" />}>
              Back to bots
            </Button>
          </Link>
        }
      />
        <div className="grid gap-6 md:grid-cols-2">
          <Card className="border-l-4 border-l-primary">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <svg className="h-5 w-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                Configuration
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-3">
                <div className="flex items-start justify-between rounded-lg bg-muted/30 p-3">
                  <div className="space-y-0.5">
                    <p className="text-xs font-medium text-muted-foreground">API URL</p>
                    <p className="text-sm font-mono break-all">{bot.apiUrl}</p>
                  </div>
                </div>
                <div className="flex items-start justify-between rounded-lg bg-muted/30 p-3">
                  <div className="space-y-0.5">
                    <p className="text-xs font-medium text-muted-foreground">WebSocket URL</p>
                    <p className="text-sm font-mono break-all">{bot.wsUrl || <span className="text-muted-foreground">Not configured</span>}</p>
                  </div>
                </div>
                <div className="flex items-start justify-between rounded-lg bg-muted/30 p-3">
                  <div className="space-y-0.5">
                    <p className="text-xs font-medium text-muted-foreground">Username</p>
                    <p className="text-sm font-mono">{bot.username}</p>
                  </div>
                </div>
                {(bot.configMapName || bot.configPath) && (
                  <div className="flex items-start justify-between rounded-lg bg-muted/30 p-3">
                    <div className="space-y-0.5">
                      <p className="text-xs font-medium text-muted-foreground">Configuration</p>
                      <p className="text-sm font-mono">{bot.configMapName || bot.configPath}</p>
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg bg-muted/30 p-3">
                    <p className="text-xs font-medium text-muted-foreground mb-1">Created</p>
                    <p className="text-xs">{new Date(bot.createdAt).toLocaleString()}</p>
                  </div>
                  <div className="rounded-lg bg-muted/30 p-3">
                    <p className="text-xs font-medium text-muted-foreground mb-1">Last Updated</p>
                    <p className="text-xs">{new Date(bot.updatedAt).toLocaleString()}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {status && (
            <Card className="border-l-4 border-l-blue-500">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <svg className="h-5 w-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                  Bot Status
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3">
                  <div className="flex items-center justify-between rounded-lg bg-muted/30 p-3">
                    <span className="text-xs font-medium text-muted-foreground">State</span>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                      {status.state || 'Unknown'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-muted/30 p-3">
                    <span className="text-xs font-medium text-muted-foreground">Trading Mode</span>
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                      status.dry_run 
                        ? 'bg-yellow-500/10 text-yellow-500' 
                        : 'bg-green-500/10 text-green-500'
                    }`}>
                      {status.dry_run ? '🔶 Dry Run' : '💰 Live'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-muted/30 p-3">
                    <span className="text-xs font-medium text-muted-foreground">Strategy</span>
                    <span className="text-sm font-mono">{status.strategy || 'Unknown'}</span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-muted/30 p-3">
                    <span className="text-xs font-medium text-muted-foreground">Stake Currency</span>
                    <span className="text-sm font-semibold">{status.stake_currency || 'Unknown'}</span>
                  </div>
                </div>

                <div className="pt-4 border-t border-border">
                  <h3 className="font-medium mb-3 flex items-center gap-2">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
                    </svg>
                    Controls
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleControl('start')}
                      disabled={!!actionLoading || normalizeState(status?.state) === 'RUNNING'}
                      leftIcon={
                        actionLoading === 'start' ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Play className="h-4 w-4" />
                        )
                      }
                      aria-label="Start bot"
                      title="Start bot"
                    >
                      Start
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => handleControl('stop')}
                      disabled={!!actionLoading || normalizeState(status?.state) === 'STOPPED'}
                      leftIcon={
                        actionLoading === 'stop' ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Square className="h-4 w-4" />
                        )
                      }
                      aria-label="Stop bot"
                      title="Stop bot"
                    >
                      Stop
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleControl('pause')}
                      disabled={
                        !!actionLoading ||
                        normalizeState(status?.state) === 'PAUSED' ||
                        normalizeState(status?.state) === 'STOPPED'
                      }
                      leftIcon={
                        actionLoading === 'pause' ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Pause className="h-4 w-4" />
                        )
                      }
                      aria-label="Pause bot"
                      title="Pause bot"
                    >
                      Pause
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleControl('reload_config')}
                      disabled={!!actionLoading || normalizeState(status?.state) === 'STOPPED'}
                      leftIcon={
                        actionLoading === 'reload_config' ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <RotateCcw className="h-4 w-4" />
                        )
                      }
                      aria-label="Reload configuration"
                      title="Reload configuration (only available when bot is running)"
                    >
                      Reload config
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {balance ? (
            <Card className="border-l-4 border-l-green-500">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <svg className="h-5 w-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Balance
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-3">
                  <div className="flex items-center justify-between rounded-lg bg-gradient-to-br from-green-500/10 to-green-600/5 p-4 border border-green-500/20">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Total Balance</p>
                      <p className="text-2xl font-bold mt-1">{balance.total?.toFixed(8) || '0'}</p>
                      <p className="text-xs text-muted-foreground mt-1">{balance.stake || 'Unknown'}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-muted/30 p-3">
                    <span className="text-xs font-medium text-muted-foreground">USD Value</span>
                    <span className="text-lg font-semibold text-green-500">${balance.value?.toFixed(2) || '0.00'}</span>
                  </div>
                </div>
                {balance.currencies && balance.currencies.length > 0 && (
                  <div className="pt-4 border-t border-border">
                    <h3 className="font-medium mb-3 flex items-center gap-2">
                      <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      Currencies
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-border">
                            <th className="text-left py-2 px-2 font-medium text-xs text-muted-foreground">Token</th>
                            <th className="text-right py-2 px-2 font-medium text-xs text-muted-foreground">Free</th>
                            <th className="text-right py-2 px-2 font-medium text-xs text-muted-foreground">Used</th>
                            <th className="text-right py-2 px-2 font-medium text-xs text-muted-foreground">Total</th>
                          </tr>
                        </thead>
                        <tbody>
                          {balance.currencies.map((curr) => (
                            <tr key={curr.currency} className="border-b border-border/50 hover:bg-muted/30 transition-colors">
                              <td className="py-2 px-2 font-semibold">{curr.currency}</td>
                              <td className="py-2 px-2 text-right font-mono text-xs">{(curr.free ?? 0).toFixed(8)}</td>
                              <td className="py-2 px-2 text-right font-mono text-xs text-muted-foreground">{(curr.used ?? 0).toFixed(8)}</td>
                              <td className="py-2 px-2 text-right font-semibold">{(curr.total ?? 0).toFixed(8)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Balance</CardTitle>
              </CardHeader>
              <CardContent>
                <Alert title="Balance unavailable">
                  Unable to load balance. The bot may be offline or unreachable.
                </Alert>
              </CardContent>
            </Card>
          )}

          <Card className="border-l-4 border-l-orange-500">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <svg className="h-5 w-5 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
                Open Trades
                <span className="ml-auto inline-flex items-center justify-center rounded-full bg-orange-500/10 px-2 py-0.5 text-xs font-semibold text-orange-500">
                  {openTrades.length}
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {openTrades.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <div className="mb-2 h-12 w-12 rounded-full bg-muted/50 flex items-center justify-center">
                    <svg className="h-6 w-6 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                    </svg>
                  </div>
                  <p className="text-sm font-medium text-muted-foreground">No open trades</p>
                  <p className="text-xs text-muted-foreground mt-1">All positions are closed</p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {openTrades.map((trade) => (
                    <li key={trade.trade_id} className="rounded-lg border border-border bg-gradient-to-r from-card to-muted/20 p-3 hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between mb-2">
                        <div className="font-semibold text-base">{trade.pair}</div>
                        <div
                          className={`text-sm font-bold ${
                            (trade.profit_abs || 0) >= 0 ? 'text-green-500' : 'text-red-500'
                          }`}
                        >
                          {(trade.profit_abs || 0) >= 0 ? '+' : ''}{trade.profit_abs?.toFixed(4) || '0'}
                          <span className="text-xs ml-1">({(trade.profit_ratio || 0).toFixed(2)}%)</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                        <div>
                          <span className="font-medium">Amount:</span> {trade.amount}
                        </div>
                        <div>
                          <span className="font-medium">Open Rate:</span> {trade.open_rate}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Recent Closed Trades ({closedTrades.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {closedTrades.length === 0 ? (
              <p className="text-muted-foreground">No closed trades</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {closedTrades.map((trade) => (
                  <li key={trade.trade_id} className="p-2 border border-border rounded">
                    <div className="font-medium">{trade.pair}</div>
                    <div className="text-muted-foreground">
                      Closed: {trade.close_date || 'Unknown'}
                      {trade.exit_reason && ` | Exit: ${trade.exit_reason}`}
                    </div>
                    <div
                      className={
                        (trade.profit_abs || 0) >= 0 ? 'text-green-500' : 'text-red-500'
                      }
                    >
                      Profit: {trade.profit_abs?.toFixed(8) || '0'} (
                      {trade.profit_ratio?.toFixed(2) || '0'}%)
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Bot Command Chat */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Bot Commands</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[600px]">
              {bot && (
                <BotCommandChat
                  botId={bot.id}
                  botName={bot.name}
                  readOnly={user?.role === 'auditor'}
                />
              )}
            </div>
          </CardContent>
        </Card>
    </div>
  );
}

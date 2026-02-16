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

import { useState, useEffect, useCallback } from 'react';
import { apiClient } from '../services/api/client.js';
import { Calendar, Filter } from 'lucide-react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/Card.js';
import { Alert } from '../components/ui/Alert.js';
import { Button } from '../components/ui/Button.js';
import { EmptyState } from '../components/ui/EmptyState.js';
import { Input } from '../components/ui/Input.js';
import { PageHeader } from '../components/ui/PageHeader.js';
import { Spinner } from '../components/ui/Spinner.js';
import { Table, TBody, TD, TH, THead, TR } from '../components/ui/Table.js';

interface AuditLog {
  id: string;
  userId: string;
  username: string | null;
  action: string;
  actionCategory: 'data_change' | 'data_access' | 'system_action' | 'auth';
  resourceType: string;
  resourceId: string | null;
  oldValue: unknown;
  newValue: unknown;
  changedFields: string[] | null;
  details: unknown;
  ipAddress: string | null;
  userAgent: string | null;
  timestamp: number;
}

interface AuditLogsResponse {
  status: string;
  data: AuditLog[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
  };
}

export function AuditLogs() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [total, setTotal] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [limit] = useState(50);
  
  // Filters
  const [actionFilter, setActionFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [resourceTypeFilter, setResourceTypeFilter] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const params = new URLSearchParams();
      params.append('limit', limit.toString());
      params.append('offset', ((currentPage - 1) * limit).toString());

      if (actionFilter) params.append('action', actionFilter);
      if (categoryFilter) params.append('actionCategory', categoryFilter);
      if (resourceTypeFilter) params.append('resourceType', resourceTypeFilter);

      const response = await apiClient.get<AuditLogsResponse>(`/audit?${params.toString()}`);
      setLogs(response.data.data);
      setTotal(response.data.pagination.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load audit logs');
    } finally {
      setLoading(false);
    }
  }, [actionFilter, categoryFilter, currentPage, limit, resourceTypeFilter]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);


  const formatTimestamp = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
  };

  const formatDetails = (details: unknown): string => {
    if (!details) return '-';
    try {
      if (typeof details === 'string') return details;
      return JSON.stringify(details, null, 2);
    } catch {
      return String(details);
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'data_change':
        return 'text-blue-400';
      case 'data_access':
        return 'text-green-400';
      case 'system_action':
        return 'text-yellow-400';
      case 'auth':
        return 'text-purple-400';
      default:
        return 'text-gray-400';
    }
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Logs"
        description="View system actions and changes (superadmin/auditor)."
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter size={20} />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Action</label>
              <Input
                type="text"
                value={actionFilter}
                onChange={(e) => {
                  setActionFilter(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="e.g., create, update, delete"
              />
            </div>
            <div>
              <label htmlFor="audit-category" className="block text-sm font-medium mb-2">
                Category
              </label>
              <select
                id="audit-category"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label="Audit category"
              >
                <option value="">All Categories</option>
                <option value="data_change">Data Change</option>
                <option value="data_access">Data Access</option>
                <option value="system_action">System Action</option>
                <option value="auth">Authentication</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Resource Type</label>
              <Input
                type="text"
                value={resourceTypeFilter}
                onChange={(e) => {
                  setResourceTypeFilter(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="e.g., bot, user"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {error && (
        <Alert variant="destructive" title="Failed to load audit logs">
          {error}
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Logs</CardTitle>
          <CardDescription>Showing {logs.length} of {total} logs</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-10">
              <Spinner />
            </div>
          ) : logs.length === 0 ? (
            <EmptyState title="No audit logs" description="Try adjusting filters or check back later." />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <THead>
                  <TR>
                    <TH>Time</TH>
                    <TH>Action</TH>
                    <TH>Category</TH>
                    <TH>Resource</TH>
                    <TH>User</TH>
                    <TH className="text-right">Details</TH>
                  </TR>
                </THead>
                <TBody>
                  {logs.map((log) => (
                    <TR key={log.id}>
                      <TD className="whitespace-nowrap">
                        <span className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatTimestamp(log.timestamp)}
                        </span>
                      </TD>
                      <TD className="font-medium">{log.action}</TD>
                      <TD>
                        <span className={`text-xs font-medium ${getCategoryColor(log.actionCategory)}`}>
                          {log.actionCategory}
                        </span>
                      </TD>
                      <TD className="whitespace-nowrap text-xs text-muted-foreground">
                        {log.resourceType}
                        {log.resourceId ? ` (${log.resourceId.substring(0, 8)}…)` : ''}
                      </TD>
                      <TD className="whitespace-nowrap text-xs text-muted-foreground">
                        {log.username || log.userId.substring(0, 8) || 'system'}
                      </TD>
                      <TD className="text-right">
                        {log.details != null ? (
                          <details className="group inline-block text-left">
                            <summary className="cursor-pointer select-none text-xs text-muted-foreground hover:text-foreground">
                              View
                            </summary>
                            <pre className="mt-2 max-h-56 w-[min(36rem,80vw)] overflow-auto rounded bg-muted p-2 text-xs">
                              {formatDetails(log.details)}
                            </pre>
                          </details>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-between">
              <Button
                variant="secondary"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {currentPage} of {totalPages}
              </span>
              <Button
                variant="secondary"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}


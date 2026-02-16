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

import { useState, useEffect } from 'react';
import { Plus, X, Edit, Trash2, Eye, EyeOff, CheckCircle2, XCircle, Loader2, ChevronDown, ChevronUp } from 'lucide-react';
import { apiClient } from '../services/api/client.js';
import { useAuth } from '../contexts/useAuth.js';
import { appLogger } from '../utils/logger.js';
import { PageHeader } from '../components/ui/PageHeader.js';
import { Alert } from '../components/ui/Alert.js';
import { Button } from '../components/ui/Button.js';
import { Input } from '../components/ui/Input.js';
import { Spinner } from '../components/ui/Spinner.js';
import { EmptyState } from '../components/ui/EmptyState.js';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card.js';

interface User {
  id: string;
  username: string;
  name: string | null;
  email: string;
  role: 'superadmin' | 'auditor' | 'user';
  isActive: boolean;
  mustChangePassword: boolean;
  lastLogin: number | null;
  createdAt: number;
}

interface UserFormData {
  username: string;
  name: string;
  email: string;
  password: string;
  role: 'superadmin' | 'auditor' | 'user';
  isActive: boolean;
  mustChangePassword: boolean;
}

export function UserManagement() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<string | null>(null);
  const [formData, setFormData] = useState<UserFormData>({
    username: '',
    name: '',
    email: '',
    password: '',
    role: 'user',
    isActive: true,
    mustChangePassword: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [expandedUser, setExpandedUser] = useState<string | null>(null);
  const [userBots, setUserBots] = useState<Record<string, Array<{ id: string; name: string }>>>({});

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await apiClient.get('/users');
      setUsers(response.data.data || []);
    } catch (err: unknown) {
      appLogger.error('Failed to fetch users:', err);
      setError('Failed to load users');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchUserBots = async (userId: string) => {
    try {
      const response = await apiClient.get(`/users/${userId}/bots`);
      setUserBots((prev) => ({
        ...prev,
        [userId]: response.data.data || [],
      }));
    } catch (err) {
      appLogger.error('Failed to fetch user bots:', err);
    }
  };

  const handleEdit = (user: User) => {
    setEditingUser(user.id);
    setFormData({
      username: user.username,
      name: user.name || '',
      email: user.email,
      password: '', // Don't pre-fill password
      role: user.role,
      isActive: user.isActive,
      mustChangePassword: user.mustChangePassword,
    });
    setShowForm(true);
    setError(null);
  };

  const handleDelete = async (userId: string) => {
    if (!confirm('Are you sure you want to delete this user?')) {
      return;
    }

    try {
      await apiClient.delete(`/users/${userId}`);
      await fetchUsers();
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosError = err as { response?: { data?: { error?: string } } };
        setError(axiosError.response?.data?.error || 'Failed to delete user');
      } else {
        setError('Failed to delete user');
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    try {
      if (editingUser) {
        // Update user
        const updateData: Omit<Partial<UserFormData>, 'name'> & { name?: string | null } = {
          username: formData.username,
          name: formData.name && formData.name.trim() ? formData.name : null, // Convert empty string to null
          email: formData.email,
          role: formData.role,
          isActive: formData.isActive,
          mustChangePassword: formData.mustChangePassword,
        };

        // Only include password if it's provided
        if (formData.password) {
          updateData.password = formData.password;
        }

        await apiClient.put(`/users/${editingUser}`, updateData);
      } else {
        // Create user
        if (!formData.password) {
          setError('Password is required for new users');
          setIsSubmitting(false);
          return;
        }

        const createData = {
          ...formData,
          name: formData.name && formData.name.trim() ? formData.name : null, // Convert empty string to null
        };
        await apiClient.post('/users', createData);
      }

      await fetchUsers();
      handleCancel();
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'response' in err) {
        const axiosError = err as { response?: { data?: { error?: string } } };
        setError(axiosError.response?.data?.error || 'Failed to save user');
      } else {
        setError('Failed to save user');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingUser(null);
    setFormData({
      username: '',
      name: '',
      email: '',
      password: '',
      role: 'user',
      isActive: true,
      mustChangePassword: false,
    });
    setError(null);
    setShowPassword(false);
  };

  const toggleUserExpansion = (userId: string) => {
    if (expandedUser === userId) {
      setExpandedUser(null);
    } else {
      setExpandedUser(userId);
      if (!userBots[userId]) {
        fetchUserBots(userId);
      }
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="User Management"
        description="Create users, manage roles, and view assigned bots."
        actions={
          <Button
            onClick={() => {
              handleCancel();
              setShowForm(true);
            }}
          >
            <Plus className="h-4 w-4" />
            Add User
          </Button>
        }
      />

      {error && (
        <Alert variant="destructive" title="Something went wrong">
          {error}
        </Alert>
      )}

      {showForm && (
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="text-lg">{editingUser ? 'Edit User' : 'Create User'}</CardTitle>
              <p className="text-sm text-muted-foreground">
                {editingUser ? 'Update user details and permissions.' : 'Create a new user account.'}
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleCancel}
              aria-label="Close form"
              title="Close"
              leftIcon={<X size={20} />}
            />
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="block text-sm font-medium">
                  Username <span className="text-destructive">*</span>
                </label>
                <Input
                  type="text"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium">Display name (optional)</label>
                <Input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="User's display name"
                  maxLength={100}
                  aria-label="Display name"
                />
              </div>
              </div>

              <div>
                <label className="block text-sm font-medium">
                  Email <span className="text-destructive">*</span>
                </label>
              <Input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />
              </div>

              <div className="relative">
                <label className="block text-sm font-medium">
                  Password{' '}
                  {!editingUser ? <span className="text-destructive">*</span> : null}
                  {editingUser ? <span className="text-muted-foreground"> (leave empty to keep current)</span> : null}
                </label>
              <Input
                type={showPassword ? 'text' : 'password'}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required={!editingUser}
                minLength={8}
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2 top-9 rounded p-1 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label className="block text-sm font-medium">
                  Role <span className="text-destructive">*</span>
                </label>
                <select
                  value={formData.role}
                  onChange={(e) =>
                    setFormData({ ...formData, role: e.target.value as 'superadmin' | 'auditor' | 'user' })
                  }
                  required
                  className="h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label="Role"
                >
                  <option value="user">User</option>
                  <option value="auditor">Auditor</option>
                  <option value="superadmin">Superadmin</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium">Status</label>
                <div className="mt-2 flex flex-wrap gap-4">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={formData.isActive}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    />
                    Active
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={formData.mustChangePassword}
                      onChange={(e) => setFormData({ ...formData, mustChangePassword: e.target.checked })}
                    />
                    Must Change Password
                  </label>
                </div>
              </div>
            </div>

              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving…
                  </>
                ) : editingUser ? (
                  'Update User'
                ) : (
                  'Create User'
                )}
              </Button>
                <Button type="button" variant="secondary" onClick={handleCancel}>
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-10">
          <Spinner />
        </div>
      ) : users.length === 0 ? (
        <EmptyState title="No users yet" description="Create your first user to get started." />
      ) : (
        <div className="grid gap-4">
          {users.map((user) => {
            const isCurrentUser = currentUser?.id === user.id;
            const roleBadgeClass =
              user.role === 'superadmin'
                ? 'border-red-500/30 bg-red-500/10 text-red-400'
                : user.role === 'auditor'
                  ? 'border-sky-500/30 bg-sky-500/10 text-sky-300'
                  : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300';

            return (
              <Card key={user.id}>
                <CardContent className="pt-6">
                  <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="min-w-0">
                          <h3 className="truncate text-base font-semibold text-foreground">
                            {user.name || user.username}
                          </h3>
                          {user.name ? (
                            <div className="mt-0.5 text-xs text-muted-foreground">@{user.username}</div>
                          ) : null}
                        </div>
                      <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${roleBadgeClass}`}>
                        {user.role}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        {user.isActive ? (
                          <>
                            <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Active
                          </>
                        ) : (
                          <>
                            <XCircle className="h-4 w-4 text-red-400" /> Inactive
                          </>
                        )}
                      </span>
                      {user.mustChangePassword ? (
                        <span className="text-xs text-amber-300">⚠ Must change password</span>
                      ) : null}
                    </div>
                    <div className="mt-3 space-y-1 text-sm text-muted-foreground">
                      <div>
                        <span className="font-medium text-foreground/80">Email:</span> {user.email}
                      </div>
                      {user.lastLogin ? (
                        <div>
                          <span className="font-medium text-foreground/80">Last login:</span>{' '}
                          {new Date(user.lastLogin).toLocaleString()}
                        </div>
                      ) : null}
                      <div>
                        <span className="font-medium text-foreground/80">Created:</span>{' '}
                        {new Date(user.createdAt).toLocaleString()}
                      </div>
                    </div>
                    {expandedUser === user.id && userBots[user.id] ? (
                      <div className="mt-4 rounded-md border border-border bg-muted/20 p-4">
                        <div className="mb-2 text-sm font-medium text-foreground">
                          Assigned bots ({userBots[user.id].length})
                        </div>
                        {userBots[user.id].length === 0 ? (
                          <div className="text-sm text-muted-foreground">No bots assigned</div>
                        ) : (
                          <ul className="space-y-1 text-sm text-foreground">
                            {userBots[user.id].map((bot) => (
                              <li key={bot.id} className="truncate">
                                • {bot.name}{' '}
                                <span className="text-xs text-muted-foreground">({bot.id.substring(0, 8)}…)</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => toggleUserExpansion(user.id)}
                      aria-label={expandedUser === user.id ? 'Hide assigned bots' : 'View assigned bots'}
                      title={expandedUser === user.id ? 'Hide assigned bots' : 'View assigned bots'}
                      leftIcon={expandedUser === user.id ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleEdit(user)}
                      aria-label="Edit user"
                      title="Edit user"
                      leftIcon={<Edit size={16} />}
                    />
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDelete(user.id)}
                      disabled={isCurrentUser}
                      aria-label={isCurrentUser ? 'Cannot delete your own account' : 'Delete user'}
                      title={isCurrentUser ? 'Cannot delete your own account' : 'Delete user'}
                      leftIcon={<Trash2 size={16} />}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

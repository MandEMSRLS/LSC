'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Swal from 'sweetalert2';

type UserProfile = {
  user_id: string;
  role: 'DISTRICT' | 'BLOCK' | 'ANCHOR';
  email: string;
  districtName: string | null;
  blockName: string | null;
  is_active: boolean;
};

export default function UserManagementPage() {
  const router = useRouter();

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);

  const [resetFor, setResetFor] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const BASE_URL = process.env.NEXT_PUBLIC_API_URL;

  /* ---------------- TOKEN ---------------- */
  useEffect(() => {
    const t = localStorage.getItem('token');
    if (!t) router.push('/login');
    else setToken(t);
  }, []);

  /* ---------------- FETCH WRAPPER ---------------- */
  const fetchWithAuth = async (url: string, options: RequestInit = {}) => {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...(options.headers || {}),
      },
    });

    if (res.status === 401) {
      localStorage.removeItem('token');
      router.push('/login');
      throw new Error('Unauthorized');
    }

    return res;
  };

  /* ---------------- LOAD USERS ---------------- */
  const loadUsers = async () => {
    if (!token) return;

    try {
      setLoading(true);

      const res = await fetchWithAuth(`${BASE_URL}/api/user/all-users`);
      const data = await res.json();

      if (!res.ok) {
        Swal.fire('Error', 'Failed to load users', 'error');
        return;
      }

      setUsers(data.users || []);

    } catch {
      Swal.fire('Error', 'Failed to load users', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) loadUsers();
  }, [token]);

  /* ---------------- RESET PASSWORD ---------------- */
  const resetPassword = async (user_id: string) => {
    if (!newPassword) {
      Swal.fire('Error', 'Enter a password', 'warning');
      return;
    }

    try {
      setSaving(true);

      const res = await fetchWithAuth(`${BASE_URL}/api/user/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ user_id, password: newPassword }),
      });

      const data = await res.json();

      if (!res.ok) {
        Swal.fire('Error', data.error || 'Failed to reset password', 'error');
        return;
      }

      Swal.fire('Success', 'Password reset successfully', 'success');

      setResetFor(null);
      setNewPassword('');
      loadUsers();

    } catch {
      Swal.fire('Error', 'Something went wrong', 'error');
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- TOGGLE ACTIVE / INACTIVE ---------------- */
  const toggleUserStatus = async (user_id: string, is_active: boolean) => {
    const action = is_active ? 'deactivate' : 'activate';

    const confirm = await Swal.fire({
      title: 'Are you sure?',
      text: `This will ${action} the user`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: `Yes, ${action}`,
    });

    if (!confirm.isConfirmed) return;

    try {
      const res = await fetchWithAuth(`${BASE_URL}/api/user/delete-user`, {
        method: 'DELETE',
        body: JSON.stringify({ user_id, action }),
      });

      const data = await res.json();

      if (!res.ok) {
        Swal.fire('Error', data.error || 'Operation failed', 'error');
        return;
      }

      Swal.fire('Success', `User ${action}d successfully`, 'success');

      loadUsers();

    } catch {
      Swal.fire('Error', 'Something went wrong', 'error');
    }
  };

  if (!token) return null;

  return (
    <div className="max-w-7xl mx-auto space-y-6 px-2 md:px-0">

      {/* HEADER */}
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-slate-900">
            User Management
          </h1>
        </div>

        <Link
          href="/dashboard/admin/users/create"
          className="border px-4 py-2 rounded text-sm hover:bg-slate-50 w-full md:w-auto text-center"
        >
          Create User +
        </Link>
      </div>

      {/* DESKTOP TABLE */}
      <div className="hidden md:block bg-white border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-100">
            <tr>
              <th className="px-4 py-3 text-left">Email</th>
              <th className="px-4 py-3 text-left">Role</th>
              <th className="px-4 py-3 text-left">District</th>
              <th className="px-4 py-3 text-left">Block</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="p-6 text-center">Loading...</td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-6 text-center text-slate-500">
                  No users found
                </td>
              </tr>
            ) : (
              users.map((u) => (
                <tr key={u.user_id} className="border-t">
                  <td className="px-4 py-3">{u.email}</td>
                  <td className="px-4 py-3">{u.role}</td>
                  <td className="px-4 py-3">{u.districtName || '—'}</td>
                  <td className="px-4 py-3">{u.blockName || '—'}</td>

                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 text-xs rounded font-medium ${
                      u.is_active
                        ? 'bg-green-100 text-green-700'
                        : 'bg-red-100 text-red-600'
                    }`}>
                      {u.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </td>

                  <td className="px-4 py-3 text-right space-x-3">
                    {resetFor === u.user_id ? (
                      <>
                        <input
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="border px-2 py-1 rounded text-sm"
                          placeholder="New password"
                        />
                        <button onClick={() => resetPassword(u.user_id)}>
                          Save
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => setResetFor(u.user_id)}
                          className="text-blue-600"
                        >
                          Reset
                        </button>

                        <button
                          onClick={() =>
                            toggleUserStatus(u.user_id, u.is_active)
                          }
                          className={
                            u.is_active ? 'text-red-600' : 'text-green-600'
                          }
                        >
                          {u.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* MOBILE */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="text-center py-6">Loading...</div>
        ) : (
          users.map((u) => (
            <div key={u.user_id} className="bg-white border rounded-lg p-4 shadow-sm">

              <p className="font-medium text-sm">{u.email}</p>
              <p className="text-xs">{u.role}</p>

              <p className="text-xs">
                Status:
                <span className={`ml-2 px-2 py-1 rounded text-xs ${
                  u.is_active
                    ? 'bg-green-100 text-green-700'
                    : 'bg-red-100 text-red-600'
                }`}>
                  {u.is_active ? 'Active' : 'Inactive'}
                </span>
              </p>

              <div className="flex gap-2 mt-2">
                <button
                  onClick={() => setResetFor(u.user_id)}
                  className="flex-1 border py-1 rounded text-sm"
                >
                  Reset
                </button>

                <button
                  onClick={() =>
                    toggleUserStatus(u.user_id, u.is_active)
                  }
                  className={`flex-1 text-white py-1 rounded text-sm ${
                    u.is_active ? 'bg-red-600' : 'bg-green-600'
                  }`}
                >
                  {u.is_active ? 'Deactivate' : 'Activate'}
                </button>
              </div>

            </div>
          ))
        )}
      </div>
    </div>
  );
}
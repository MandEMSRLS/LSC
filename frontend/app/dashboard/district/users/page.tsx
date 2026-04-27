'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

type UserProfile = {
  user_id: string;
  role: 'DISTRICT' | 'BLOCK' | 'ANCHOR';
  email: string;
  districtName: string | null;
  blockName: string | null;
};

export default function UserManagementPage() {
  const router = useRouter();

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);

  const [resetFor, setResetFor] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const BASE_URL = process.env.NEXT_PUBLIC_API_URL;

  //  Get token on client only
  useEffect(() => {
    const t = localStorage.getItem('token');

    if (!t) {
      router.push('/login');
    } else {
      setToken(t);
    }
  }, []);

  //  Common fetch wrapper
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

  //  Load Users
  const loadUsers = async () => {
    if (!token) return;

    try {
      setLoading(true);

      const res = await fetchWithAuth(`${BASE_URL}/api/user/all-users`);
      const data = await res.json();

      setUsers(data.users || []);
    } catch {
      setErrorMsg('Failed to load users');
      setMessage(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) loadUsers();
  }, [token]);

  //  Reset Password
  const resetPassword = async (user_id: string) => {
    if (!newPassword) {
      setErrorMsg('Enter a password');
      return;
    }

    try {
      setSaving(true);

      const res = await fetchWithAuth(`${BASE_URL}/api/user/reset-password`, {
        method: 'POST',
        body: JSON.stringify({ user_id, password: newPassword }),
      });

      const data = await res.json();

      setMessage(data.message || 'Password reset successfully');
      setErrorMsg(null);

      setResetFor(null);
      setNewPassword('');
      loadUsers();
    } catch {
      setErrorMsg('Failed to reset password');
      setMessage(null);
    } finally {
      setSaving(false);
    }
  };

  //  Delete User
  // const deleteUser = async (user_id: string) => {
  //   if (!confirm('Delete this user permanently?')) return;

  //   try {
  //     const res = await fetchWithAuth(`${BASE_URL}/api/user/delete-user`, {
  //       method: 'DELETE',
  //       body: JSON.stringify({ user_id }),
  //     });

  //     const data = await res.json();

  //     setMessage(data.message || 'User deleted successfully');
  //     setErrorMsg(null);

  //     loadUsers();
  //   } catch {
  //     setErrorMsg('Failed to delete user');
  //     setMessage(null);
  //   }
  // };

  //  Auto hide messages
  useEffect(() => {
    if (message || errorMsg) {
      const timer = setTimeout(() => {
        setMessage(null);
        setErrorMsg(null);
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [message, errorMsg]);

  //  Prevent hydration mismatch
  if (!token) return null;

  return (
  <div className="max-w-7xl mx-auto space-y-6 px-2 md:px-0">

    {/*  Messages */}
    {message && (
      <div className="bg-green-100 text-green-700 px-4 py-2 rounded text-sm">
        {message}
      </div>
    )}

    {errorMsg && (
      <div className="bg-red-100 text-red-700 px-4 py-2 rounded text-sm">
        {errorMsg}
      </div>
    )}

    {/* HEADER */}
    <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-3">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-slate-900 mt-6">
          User Management
        </h1>
        <p className="text-sm text-slate-600">
          Manage Block users
        </p>
      </div>

      <Link
        href="/dashboard/district/users/create"
        className="border px-4 py-2 rounded text-sm hover:bg-slate-50 w-full md:w-auto text-center">
        Create User +
      </Link>
    </div>

    {/*  DESKTOP TABLE */}
    <div className="hidden md:block bg-white border rounded-xl overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-slate-100">
          <tr>
            <th className="px-4 py-3 text-left">Email</th>
            <th className="px-4 py-3 text-left">Role</th>
            <th className="px-4 py-3 text-left">District</th>
            <th className="px-4 py-3 text-left">Block</th>
            <th className="px-4 py-3 text-right">Actions</th>
          </tr>
        </thead>

        <tbody>
          {loading ? (
            <tr>
              <td colSpan={5} className="p-6 text-center">Loading...</td>
            </tr>
          ) : users.length === 0 ? (
            <tr>
              <td colSpan={5} className="p-6 text-center text-slate-500">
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
                      <button
                        onClick={() => resetPassword(u.user_id)}
                        className="text-blue-700 text-sm"
                      >
                        {saving ? 'Saving...' : 'Save'}
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => setResetFor(u.user_id)}
                        className="text-blue-700 text-sm"
                      >
                        Reset
                      </button>
                      {/* <button
                        onClick={() => deleteUser(u.user_id)}
                        className="text-red-600 text-sm"
                      >
                        Delete
                      </button> */}
                    </>
                  )}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>

    {/*  MOBILE CARDS */}
    <div className="md:hidden space-y-3">
      {loading ? (
        <div className="text-center py-6">Loading...</div>
      ) : users.length === 0 ? (
        <div className="text-center text-slate-500 py-6">
          No users found
        </div>
      ) : (
        users.map((u) => (
          <div
            key={u.user_id}
            className="bg-white border rounded-lg p-4 space-y-2 shadow-sm"
          >
            <div className="flex justify-between items-center">
              <p className="font-medium text-sm break-all">{u.email}</p>
              <span className="text-xs bg-slate-100 px-2 py-1 rounded">
                {u.role}
              </span>
            </div>

            <p className="text-xs text-slate-600">
              District: {u.districtName || '—'}
            </p>

            {u.blockName && (
              <p className="text-xs text-slate-600">
                Block: {u.blockName}
              </p>
            )}

            {/* ACTIONS */}
            <div className="flex flex-col gap-2 pt-2">

              {resetFor === u.user_id ? (
                <>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="border px-2 py-1 rounded text-sm w-full"
                    placeholder="New password"
                  />

                  <button
                    onClick={() => resetPassword(u.user_id)}
                    className="bg-blue-600 text-white py-1 rounded text-sm"
                  >
                    {saving ? 'Saving...' : 'Save Password'}
                  </button>
                </>
              ) : (
                <div className="flex gap-2">
                  <button
                    onClick={() => setResetFor(u.user_id)}
                    className="flex-1 border py-1 rounded text-sm"
                  >
                    Reset
                  </button>

                  {/* <button
                    onClick={() => deleteUser(u.user_id)}
                    className="flex-1 bg-red-600 text-white py-1 rounded text-sm"
                  >
                    Delete
                  </button> */}
                </div>
              )}

            </div>
          </div>
        ))
      )}
    </div>
  </div>
);
}
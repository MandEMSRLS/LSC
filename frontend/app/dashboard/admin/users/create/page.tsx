'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2';

type District = { id: string; name: string };
type Block = { id: string; name: string; district_id: string };

export default function CreateAdminUserPage() {
  const router = useRouter();

  const [role, setRole] = useState<'DISTRICT' | 'BLOCK'>('DISTRICT');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [blockId, setBlockId] = useState('');

  const [districts, setDistricts] = useState<District[]>([]);
  const [blocks, setBlocks] = useState<Block[]>([]);

  const [saving, setSaving] = useState(false);

  /* ---------------- LOAD DATA ---------------- */
  useEffect(() => {
    const loadRefs = async () => {
      try {
        const token = localStorage.getItem('token');

        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/public/getDistrictBlock`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) throw new Error();

        const { districts, blocks } = await response.json();

        setDistricts(districts);
        setBlocks(blocks);

      } catch {
        Swal.fire('Error', 'Failed to load districts & blocks', 'error');
      }
    };

    loadRefs();
  }, []);

  /* ---------------- CREATE USER ---------------- */
  const createUser = async () => {

    if (!email || !password) {
      Swal.fire('Error', 'Email and password are required', 'warning');
      return;
    }

    if (role === "DISTRICT" && !districtId) {
      Swal.fire('Error', 'Please select a district', 'warning');
      return;
    }

    if (role === "BLOCK" && (!districtId || !blockId)) {
      Swal.fire('Error', 'Please select district and block', 'warning');
      return;
    }

    try {
      setSaving(true);

      const token = localStorage.getItem('token');

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/user/create-user`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            email,
            password,
            role,
            district_id: districtId || null,
            block_id: blockId || null,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        Swal.fire('Error', data.error || 'User creation failed', 'error');
        return;
      }

      await Swal.fire('Success', 'User created successfully', 'success');

      // reset form
      setEmail('');
      setPassword('');
      setDistrictId('');
      setBlockId('');
      setRole('DISTRICT');

    } catch {
      Swal.fire('Error', 'Server error. Please try again.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">

      {/* HEADER */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Create Admin User
          </h1>
          <p className="text-sm text-slate-600">
            Create District or Block level administrators
          </p>
        </div>

        <button
          onClick={() => router.back()}
          className="border px-4 py-2 rounded text-sm hover:bg-slate-50"
        >
          Back ←
        </button>
      </div>

      {/* FORM */}
      <div className="bg-white border rounded-lg p-6 space-y-4">

        {/* ROLE */}
        <div>
          <label className="text-sm font-medium">Role</label>
          <select
            value={role}
            onChange={(e) => {
              setRole(e.target.value as any);
              setBlockId('');
            }}
            className="w-full border rounded px-3 py-2 mt-1"
          >
            <option value="DISTRICT">District Admin</option>
            <option value="BLOCK">Block Admin</option>
          </select>
        </div>

        {/* EMAIL */}
        <div>
          <label className="text-sm font-medium">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full border rounded px-3 py-2 mt-1"
          />
        </div>

        {/* PASSWORD */}
        <div>
          <label className="text-sm font-medium">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full border rounded px-3 py-2 mt-1"
          />
        </div>

        {/* DISTRICT */}
        <div>
          <label className="text-sm font-medium">District</label>
          <select
            value={districtId}
            onChange={(e) => setDistrictId(e.target.value)}
            className="w-full border rounded px-3 py-2 mt-1"
          >
            <option value="">Select district</option>
            {districts.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
        </div>

        {/* BLOCK */}
        {role === 'BLOCK' && (
          <div>
            <label className="text-sm font-medium">Block</label>
            <select
              value={blockId}
              onChange={(e) => setBlockId(e.target.value)}
              className="w-full border rounded px-3 py-2 mt-1"
            >
              <option value="">Select block</option>
              {blocks
                .filter(b => b.district_id === districtId)
                .map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
            </select>
          </div>
        )}

        {/* ACTIONS */}
        <div className="flex justify-between pt-4">
          <button
            onClick={() => router.back()}
            className="border px-4 py-2 rounded hover:bg-slate-50"
          >
            Cancel
          </button>

          <button
            onClick={createUser}
            disabled={saving}
            className="bg-slate-800 text-white px-5 py-2 rounded hover:bg-slate-700 disabled:opacity-50"
          >
            {saving ? 'Creating…' : 'Create User'}
          </button>
        </div>

      </div>
    </div>
  );
}
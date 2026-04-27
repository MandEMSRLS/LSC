'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2';

type Category = {
  id: string;
  name: string;
};

type ServiceItem = {
  id: string;
  name: string;
  category_id: string;
  category_name: string;
  category: string;
};

export default function ServicesOnlyPage() {
  const router = useRouter();

  const [categories, setCategories] = useState<Category[]>([]);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [newService, setNewService] = useState({
    name: '',
    category_id: '',
  });

  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [editingServiceName, setEditingServiceName] = useState('');

  /* ---------------- LOAD SERVICES ---------------- */
  const loadData = async () => {
    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/public/all-services`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!res.ok) {
        localStorage.removeItem('token');
        router.push('/login');
        return;
      }

      const result = await res.json();
      const serviceData = result.services || result;

      const normalizedServices: ServiceItem[] = serviceData.map((s: any) => ({
        id: s.id,
        name: s.name,
        category_id: s.category_id,
        category_name: s.category_name,
        category: s.category,
      }));

      setServices(normalizedServices);

    } catch (err) {
      console.error(err);
      setError('Failed to load services');
    } finally {
      setLoading(false);
    }
  };

  /* ---------------- LOAD CATEGORIES ---------------- */
  const loadCategories = async () => {
    try {
      const token = localStorage.getItem('token');

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/categories/categories`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await res.json();

      if (!res.ok) throw new Error();

      setCategories(data.categories || data || []);

    } catch (err) {
      console.error('Category load error');
    }
  };

  useEffect(() => {
    loadData();
    loadCategories();
  }, []);

  /* ---------------- ADD SERVICE ---------------- */
  const addService = async () => {
    if (!newService.category_id) {
      Swal.fire('Select Category', 'Please select category first', 'warning');
      return;
    }

    if (!newService.name.trim()) {
      Swal.fire('Enter Service', 'Please enter service name', 'warning');
      return;
    }

    try {
      const token = localStorage.getItem('token');

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/public/create-service`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: newService.name.trim(),
            category_id: newService.category_id,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        Swal.fire('Error', data.error || 'Failed to add service', 'error');
        return;
      }

      Swal.fire('Success', 'Service added', 'success');

      setNewService((prev) => ({ ...prev, name: '' }));
      loadData();

    } catch (err) {
      console.error(err);
      Swal.fire('Error', 'Something went wrong', 'error');
    }
  };

  /* ---------------- UPDATE SERVICE ---------------- */
  const updateService = async (id: string) => {
    if (!editingServiceName.trim()) return;

    try {
      const token = localStorage.getItem('token');

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/public/update-service`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            id,
            name: editingServiceName.trim(),
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        Swal.fire('Error', data.error || 'Update failed', 'error');
        return;
      }

      Swal.fire('Updated', 'Service updated', 'success');

      setEditingServiceId(null);
      setEditingServiceName('');
      loadData();

    } catch (err) {
      console.error(err);
      Swal.fire('Error', 'Something went wrong', 'error');
    }
  };

  /* ---------------- DELETE SERVICE ---------------- */
  const deleteService = async (id: string) => {
    const confirm = await Swal.fire({
      title: 'Are you sure?',
      text: 'This will delete the service',
      icon: 'warning',
      showCancelButton: true,
    });

    if (!confirm.isConfirmed) return;

    try {
      const token = localStorage.getItem('token');

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/public/delete-service`,
        {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ id }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        Swal.fire('Error', data.error || 'Delete failed', 'error');
        return;
      }

      Swal.fire('Deleted', 'Service removed', 'success');
      loadData();

    } catch (err) {
      console.error(err);
      Swal.fire('Error', 'Something went wrong', 'error');
    }
  };

  if (loading) return <p className="p-6 text-slate-600">Loading services...</p>;

  return (
    <div className="max-w-5xl mx-auto space-y-8 p-6">

      {/* HEADER */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Services List ({services.length})
        </h1>
      </div>

      {/* ADD SERVICE */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

          <select
            value={newService.category_id}
            onChange={(e) =>
              setNewService({ ...newService, category_id: e.target.value })
            }
            className="border px-4 py-2 rounded-lg text-sm"
          >
            <option value="">Assign to Category...</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <input
            value={newService.name}
            disabled={!newService.category_id}
            onChange={(e) =>
              setNewService({ ...newService, name: e.target.value })
            }
            placeholder={
              newService.category_id
                ? "Service Name"
                : "Select category first"
            }
            className="border px-4 py-2 rounded-lg text-sm disabled:bg-gray-100"
          />

          <button
            onClick={addService}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg font-bold"
          >
            Add Services
          </button>
        </div>
      </section>

      {/* TABLE */}
      <section className="bg-white border rounded-xl overflow-hidden shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 border-b">
            <tr>
              <th className="px-6 py-4">Category</th>
              <th className="px-6 py-4">Type of Category</th>
              <th className="px-6 py-4">Service</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>

          <tbody>
            {services.map((s) => (
              <tr key={s.id} className="border-t hover:bg-slate-50">

                <td className="px-6 py-4">{s.category_name}</td>
                <td className="px-6 py-4">{s.category}</td>

                <td className="px-6 py-4">
                  {editingServiceId === s.id ? (
                    <input
                      value={editingServiceName}
                      onChange={(e) => setEditingServiceName(e.target.value)}
                      className="border px-2 py-1 rounded"
                    />
                  ) : (
                    s.name
                  )}
                </td>

                <td className="px-6 py-4 text-right space-x-3">
                  {editingServiceId === s.id ? (
                    <>
                      <button onClick={() => updateService(s.id)}>Save</button>
                      <button onClick={() => setEditingServiceId(null)}>Cancel</button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => {
                          setEditingServiceId(s.id);
                          setEditingServiceName(s.name);
                        }}
                        className="text-blue-600"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => deleteService(s.id)}
                        className="text-red-500"
                      >
                        Delete
                      </button>
                    </>
                  )}
                </td>

              </tr>
            ))}

            {services.length === 0 && (
              <tr>
                <td colSpan={4} className="text-center p-6 text-slate-400">
                  No services found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
    </div>
  );
}
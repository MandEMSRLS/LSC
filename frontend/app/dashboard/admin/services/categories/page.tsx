'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2';

type Category = {
  id: string;
  name: string;
  category?: string; // ✅ NEW COLUMN
  service_count?: number;
};

export default function ServiceCategoriesPage() {
  const router = useRouter();

  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // ADD STATE
  const [newCategory, setNewCategory] = useState('');
  const [newCategoryDesc, setNewCategoryDesc] = useState('');

  // EDIT STATE
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingCategoryName, setEditingCategoryName] = useState('');
  const [editingCategoryDesc, setEditingCategoryDesc] = useState('');

  /* ---------------- LOAD DATA ---------------- */
  const loadData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/categories/categories`,
        {
          headers: {
            'Content-Type': 'application/json',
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
      setCategories(result.categories);

      console.log('Loaded categories:', result.categories);

    } catch (err) {
      console.error(err);
      setError('Failed to load categories');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  /* ---------------- ADD CATEGORY ---------------- */
  const addCategory = async () => {
    if (!newCategory.trim()) return;

    try {
      const token = localStorage.getItem('token');

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/categories/add-category`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: newCategory.trim(),
            category: newCategoryDesc.trim(),
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) throw new Error(data.error);

      Swal.fire('Success!', 'Category added!', 'success');

      setNewCategory('');
      setNewCategoryDesc('');
      loadData();

    } catch (err: any) {
      Swal.fire('Error', err.message, 'error');
    }
  };

  /* ---------------- UPDATE CATEGORY ---------------- */
  const updateCategory = async (id: string) => {
    if (!editingCategoryName.trim()) return;

    try {
      const token = localStorage.getItem('token');

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/categories/update-category`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            id,
            name: editingCategoryName.trim(),
            category: editingCategoryDesc.trim(),
          }),
        }
      );

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      Swal.fire('Updated!', 'Category updated!', 'success');

      setEditingCategoryId(null);
      setEditingCategoryName('');
      setEditingCategoryDesc('');
      loadData();

    } catch (err: any) {
      Swal.fire('Error', err.message, 'error');
    }
  };

  /* ---------------- DELETE CATEGORY ---------------- */
  const deleteCategory = async (cat: Category) => {
    if ((cat.service_count || 0) > 0) {
      Swal.fire(
        'Cannot Delete',
        `${cat.service_count} services exist`,
        'warning'
      );
      return;
    }

    const confirm = await Swal.fire({
      title: 'Delete?',
      text: cat.name,
      icon: 'warning',
      showCancelButton: true,
    });

    if (!confirm.isConfirmed) return;

    try {
      const token = localStorage.getItem('token');

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/categories/delete-category`,
        {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ id: cat.id }),
        }
      );

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      Swal.fire('Deleted!', 'Category removed', 'success');
      loadData();

    } catch (err: any) {
      Swal.fire('Error', err.message, 'error');
    }
  };

  if (loading) return <p className="p-6">Loading...</p>;

  return (
    <div className="max-w-5xl mx-auto p-6 space-y-8">

      {/* HEADER */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Service Categories
        </h1>
        <p className="text-sm text-slate-500">
          Manage categories for your services
        </p>
      </div>

      {/* ADD CARD */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-5">
        <h2 className="text-sm font-semibold text-slate-600 mb-4">
          Add New Category
        </h2>

        <div className="grid md:grid-cols-3 gap-3">
          <input
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="Category name"
            className="border border-slate-300 px-3 py-2 rounded-lg text-sm focus:ring-2 focus:ring-slate-200 outline-none"
          />
          <select
            value={newCategoryDesc}
            onChange={(e) => setNewCategoryDesc(e.target.value)}
            className="border border-slate-300 px-3 py-2 rounded-lg text-sm focus:ring-2 focus:ring-slate-200 outline-none bg-white"
          >
            <option value="">Select Type</option>
            <option value="SALES">Sales</option>
            <option value="SERVICES">Services</option>
          </select>
          <button
            onClick={addCategory}
            className="bg-slate-900 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-slate-800 transition"
          >
            Add Category
          </button>
        </div>
      </div>

      {/* TABLE CARD */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <table className="w-full text-sm">

          {/* HEADER */}
          <thead className="bg-slate-50 text-slate-600 uppercase text-xs">
            <tr>
              <th className="px-6 py-3 text-left">Name</th>
              <th className="px-6 py-3 text-left">Type</th>
              <th className="px-6 py-3 text-center">Services</th>
              <th className="px-6 py-3 text-right">Actions</th>
            </tr>
          </thead>

          {/* BODY */}
          <tbody className="divide-y">
            {categories.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50 transition">

                {/* NAME */}
                <td className="px-6 py-4">
                  {editingCategoryId === c.id ? (
                    <input
                      value={editingCategoryName}
                      onChange={(e) => setEditingCategoryName(e.target.value)}
                      className="border px-2 py-1 rounded w-full"
                    />
                  ) : (
                    <span className="font-medium text-slate-800">
                      {c.name}
                    </span>
                  )}
                </td>

                {/*  */}
                <td className="px-6 py-4 text-slate-600">
                  {editingCategoryId === c.id ? (
                    <select
                      value={editingCategoryDesc}
                      onChange={(e) => setEditingCategoryDesc(e.target.value)}
                      className="border border-slate-300 px-2 py-1 rounded w-full bg-white text-sm"
                    >
                      <option value="">Select Type</option>
                      <option value="SALES">Sales</option>
                      <option value="SERVICES">Services</option>
                    </select>
                  ) : (
                    <span className="px-2 py-1 bg-slate-100 rounded text-xs font-medium">
                      {c.category || '-'}
                    </span>
                  )}
                </td>

                {/* SERVICE COUNT */}
                <td className="px-6 py-4 text-center">
                  <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs font-semibold">
                    {c.service_count || 0}
                  </span>
                </td>

                {/* ACTIONS */}
                <td className="px-6 py-4 text-right space-x-3">
                  {editingCategoryId === c.id ? (
                    <>
                      <button
                        onClick={() => updateCategory(c.id)}
                        className="text-blue-600 font-medium hover:underline"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingCategoryId(null)}
                        className="text-slate-500 hover:underline"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        onClick={() => {
                          setEditingCategoryId(c.id);
                          setEditingCategoryName(c.name);
                          setEditingCategoryDesc(c.category || '');
                        }}
                        className="text-blue-600 hover:text-blue-800"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => deleteCategory(c)}
                        className={`${c.service_count
                          ? 'text-slate-300 cursor-not-allowed'
                          : 'text-red-500 hover:text-red-700'
                          }`}
                      >
                        Delete
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}

            {/* EMPTY STATE */}
            {categories.length === 0 && (
              <tr>
                <td colSpan={4} className="text-center py-10 text-slate-400">
                  No categories found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
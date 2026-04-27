'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Swal from 'sweetalert2';
import LocationMap from '@/app/components/LocationMap';

type MasterItem = {
  id: string;
  name: string;
  category?: 'SALES' | 'SERVICES';
  category_id?: string; // ✅ ADD THIS
};

const tabs = ['Basic Profile', 'Services', 'Bank', 'Contacts & Geo'];

// ✅ DATE FORMAT FIX
const formatDate = (date: string) => {
  if (!date) return '';
  return new Date(date).toISOString().split('T')[0];
};

export default function EditLSCPage() {
  const params = useParams();
  const id = params?.id as string;
  const router = useRouter();
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(true);
  const [districts, setDistricts] = useState<MasterItem[]>([]);
  const [blocks, setBlocks] = useState<MasterItem[]>([]);
  const [allServices, setAllServices] = useState<MasterItem[]>([]);
  const [allCategories, setAllCategories] = useState<MasterItem[]>([]);
  const [form, setForm] = useState<any>({});
  const [selectedType, setSelectedType] = useState<'SALES' | 'SERVICES' | ''>('');
  const [dataByType, setDataByType] = useState({
    SALES: {
      categories: [] as string[],
      services: [] as string[],
    },
    SERVICES: {
      categories: [] as string[],
      services: [] as string[],
    },
  });
  const selectedCategories = selectedType
    ? dataByType[selectedType].categories
    : [];

  const selectedServices = selectedType
    ? dataByType[selectedType].services
    : [];

  const getData = (res: any, key?: string) => {
    if (!res) return [];
    if (key && res[key]) return res[key];
    if (res.data) return res.data;
    if (Array.isArray(res)) return res;
    return [];
  };

  const handleChange = (e: any) => {
    const { name, value, type, checked } = e.target;
    setForm((prev: any) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };


  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      const [lscRes, catRes, allServRes] = await Promise.all([
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/lsc/${id}`, { headers }).then(r => r.json()),
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/categories/categories`, { headers }).then(r => r.json()),
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/public/all-services`, { headers }).then(r => r.json()),
      ]);

      const lsc = lscRes.data || lscRes;

      const categoriesData: MasterItem[] = getData(catRes, 'categories');
      const servicesData: MasterItem[] = getData(allServRes, 'services');

      //  master data
      setAllCategories(categoriesData);
      setAllServices(servicesData);

      setForm({
        ...lsc,
        date_of_establishment: formatDate(lsc.date_of_establishment),
        clf_formation_date: formatDate(lsc.clf_formation_date),
      });

      setDistricts([{ id: lsc.district_id, name: lsc.district_name }]);
      setBlocks([{ id: lsc.block_id, name: lsc.block_name }]);

      // ✅ categories split
      const salesCategories = (lsc.categories || []).filter((id: string) =>
        categoriesData.some((c: MasterItem) => c.id === id && c.category === 'SALES')
      );

      const serviceCategories = (lsc.categories || []).filter((id: string) =>
        categoriesData.some((c: MasterItem) => c.id === id && c.category === 'SERVICES')
      );

      // ✅ IMPORTANT: DO NOT split services using category
      // just assign them → UI will handle
      setDataByType({
        SALES: {
          categories: salesCategories,
          services: lsc.services || [],
        },
        SERVICES: {
          categories: serviceCategories,
          services: lsc.services || [],
        },
      });

      // auto select
      if (salesCategories.length > 0) setSelectedType('SALES');
      else if (serviceCategories.length > 0) setSelectedType('SERVICES');

    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Something went wrong while loading data',
      });
    } finally {
      setLoading(false);
    }
  }, [id]);


  useEffect(() => {
    loadData();
  }, [loadData]);

  // ✅ CATEGORY CLICK

  const handleCategoryClick = (catId: string) => {
    if (!selectedType) return;

    setDataByType(prev => {
      const current = prev[selectedType];

      const updatedCategories = current.categories.includes(catId)
        ? current.categories.filter(id => id !== catId)
        : [...current.categories, catId];

      return {
        ...prev,
        [selectedType]: {
          ...current,
          categories: updatedCategories,
        },
      };
    });
  };


  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      Swal.fire({
        icon: 'warning',
        title: 'Not Supported',
        text: 'Geolocation is not supported in your browser',
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        setForm((prev: any) => ({
          ...prev,
          latitude: lat.toString(),
          longitude: lng.toString(),
        }));
      },
      (error) => {
        console.error(error);
        Swal.fire({
          icon: 'error',
          title: 'Location Error',
          text: 'Unable to fetch your location',
        });
      }
    );
  };


  // ✅ UPDATE FUNCTION
  const handleUpdate = async () => {
    try {
      const token = localStorage.getItem('token');

      const payload = {
        ...form,
        services: Array.from(new Set([
          ...dataByType.SALES.services,
          ...dataByType.SERVICES.services,
        ])),
        categories: [
          ...dataByType.SALES.categories,
          ...dataByType.SERVICES.categories,
        ],
      };

      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/lsc/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.message);

      Swal.fire({
        icon: 'success',
        title: 'Updated!',
        text: 'LSC details updated successfully',
        confirmButtonColor: '#2563eb',
      });

    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: err.message || 'Something went wrong',
        confirmButtonColor: '#dc2626',
      });
    }
  };

  if (loading) return <div className="p-10">Loading...</div>;

  return (
    <div className="max-w-5xl mx-auto bg-white border rounded p-6 mt-6 shadow-sm">

      {/* HEADER */}
      <div className="flex justify-between items-center mb-4">
        <h2 className="text-lg font-semibold text-slate-700">Edit LSC Details</h2>
        <button
          onClick={handleUpdate}
          className="bg-blue-600 text-white px-5 py-2 text-sm rounded shadow hover:bg-blue-700"
        >
          Send for Approval
        </button>
      </div>

      {/* ✅ PROGRESS BAR */}
      <div className="mb-4">
        <div className="flex justify-between text-xs text-slate-500 mb-1">
          {tabs.map((t, i) => (
            <span key={t}>{t}</span>
          ))}
        </div>

        <div className="w-full bg-slate-200 rounded h-2">
          <div
            className="bg-blue-600 h-2 rounded transition-all duration-300"
            style={{
              width: `${((activeTab + 1) / tabs.length) * 100}%`,
            }}
          />
        </div>
      </div>

      {/* TABS */}
      <div className="flex border-b mb-6">
        {tabs.map((t, i) => (
          <button
            key={t}
            onClick={() => setActiveTab(i)}
            className={`px-4 py-2 text-sm ${activeTab === i ? 'border-b-2 border-blue-600 text-blue-600' : ''
              }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* BASIC PROFILE */}
      {activeTab === 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="CLF Code" name="clf_code" value={form.clf_code} onChange={handleChange} />
          <Input label="CLF Name" name="clf_name" value={form.clf_name} onChange={handleChange} />
          <Input label="CLF Formation Date" type="date" name="clf_formation_date" value={form.clf_formation_date} onChange={handleChange} />
          <Input label="Operator Name" name="operator_name" value={form.operator_name} onChange={handleChange} />
          <Input label="Contact Number" name="contact_details" value={form.contact_details} onChange={handleChange} />
          <Input label="Staff Count" name="staff_count" value={form.staff_count} onChange={handleChange} />
          <Input label="LSC Name" name="lsc_name" value={form.lsc_name} onChange={handleChange} />
          <Input label="Date of Establishment" type="date" name="date_of_establishment" value={form.date_of_establishment} onChange={handleChange} />

          <Select label="District" name="district_id" value={form.district_id} options={districts} onChange={handleChange} />
          <Select label="Block" name="block_id" value={form.block_id} options={blocks} onChange={handleChange} />

          <Input label="Village" name="village" value={form.village || ''} onChange={handleChange} />
          <Input label="Gram Panchayat" name="gp" value={form.gp || ''} onChange={handleChange} />
          <div className="flex gap-6 pt-4 border-t border-slate-100">
            <Checkbox label="LSC has Building" name="has_building" checked={form.has_building} onChange={handleChange} />
            <Checkbox label="LSC has Furniture" name="has_furniture" checked={form.has_furniture} onChange={handleChange} />
          </div>
        </div>
      )}

      {/* SERVICES TAB */}
      {activeTab === 1 && (
        <div className="space-y-6">

          <label className="text-sm font-semibold">Type *</label>
          <div className="flex gap-2">
            {['SALES', 'SERVICES'].map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => setSelectedType(type as any)}
                className={`px-4 py-2 rounded border ${selectedType === type ? 'bg-blue-600 text-white' : ''
                  }`}
              >
                {type}
              </button>
            ))}
          </div>

          <div>
            <label className="text-xs text-slate-500">Categories</label>
            <div className="grid grid-cols-3 gap-2 mt-2">
              {allCategories
                .filter(cat => cat.category === selectedType)
                .map(cat => (
                  // {allCategories.map(cat => (
                  <button
                    key={cat.id}
                    onClick={() => handleCategoryClick(cat.id)}
                    className={`p-2 border text-xs rounded ${selectedType && dataByType[selectedType].categories.includes(cat.id)
                      ? 'bg-blue-600 text-white'
                      : ''
                      }`}
                  >
                    {cat.name}
                  </button>
                ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-slate-500">Services</label>
            <div className="grid grid-cols-3 gap-2 mt-2">

              {allServices
                .filter((s: MasterItem) => {
                  if (!selectedType) return false;

                  const selectedCatIds = dataByType[selectedType].categories;

                  return (
                    selectedCatIds.includes(String(s.category_id)) ||
                    dataByType[selectedType].services.includes(String(s.id))
                  );
                })
                .map((s: MasterItem) => (
                  <button
                    key={s.id}
                    onClick={() => {
                      if (!selectedType) return;

                      setDataByType(prev => {
                        const current = prev[selectedType];

                        const updatedServices = current.services.includes(s.id)
                          ? current.services.filter(id => id !== s.id)
                          : [...current.services, s.id];

                        return {
                          ...prev,
                          [selectedType]: {
                            ...current,
                            services: updatedServices,
                          },
                        };
                      });
                    }}
                    className={`p-2 border text-xs rounded ${selectedType &&
                      dataByType[selectedType].services.includes(String(s.id))
                      ? 'bg-green-600 text-white'
                      : ''
                      }`}
                  >
                    {s.name}
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* BANK */}
      {activeTab === 2 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="Bank Name" name="bank_name" value={form.bank_name} onChange={handleChange} />
          <Input label="Account Number" name="account_no" value={form.account_no} onChange={handleChange} />
          <Input label="IFSC Code" name="ifsc" value={form.ifsc} onChange={handleChange} />
          <Input label="Branch Name" name="branch" value={form.branch} onChange={handleChange} />
        </div>
      )}

      {activeTab === 3 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

          <Input label="Latitude" name="latitude" value={form.latitude || ""} onChange={handleChange} />
          <Input label="Longitude" name="longitude" value={form.longitude || ""} onChange={handleChange} />

          {/*  BUTTONS */}
          <div className="col-span-2">
            <div className="flex gap-2 mb-3">
              <button
                type="button"
                onClick={handleGetLocation}
                className="bg-blue-600 text-white px-4 py-2 rounded"
              >
                Capture Current Location
              </button>

              <button
                type="button"
                onClick={() =>
                  setForm((prev: any) => ({
                    ...prev,
                    latitude: '',
                    longitude: '',
                  }))
                }
                className="bg-red-500 text-white px-4 py-2 rounded"
              >
                Reset Location
              </button>
            </div>

            {/* ✅ MAP */}
            <LocationMap
              latitude={form.latitude || 25.57}
              longitude={form.longitude || 91.88}
              setForm={setForm}
            />
          </div>
        </div>
      )}
    </div>
  );
}

/* UI Helpers */
function Input({ label, name, onChange, ...props }: any) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[11px] text-slate-500 uppercase">{label}</label>
      <input {...props} name={name} onChange={onChange} className="border px-3 py-2 text-sm rounded" />
    </div>
  );
}

function Select({ label, name, options, value, onChange }: any) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-[11px] text-slate-500 uppercase">{label}</label>
      <select name={name} value={value} onChange={onChange} className="border px-3 py-2 text-sm rounded">
        <option value="">Select</option>
        {options.map((o: any) => (
          <option key={o.id} value={o.id}>{o.name}</option>
        ))}
      </select>
    </div>
  );
}

function Checkbox({ label, name, checked, onChange }: any) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" name={name} checked={checked} onChange={onChange} />
      {label}
    </label>
  );
}
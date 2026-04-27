'use client';

import { useEffect, useState, useCallback, ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2';
import LocationMap from '@/app/components/LocationMap';


/* ---------- TYPES & INTERFACES ---------- */
type MasterItem = { id: string; name: string; category?: 'SALES' | 'SERVICES' };

interface LSCFormState {
  lsc_name: string;
  date_of_establishment: string;
  district_id: string;
  block_id: string;
  village: string;
  gp: string;
  clf_code: string;
  clf_name: string;
  clf_formation_date: string;
  operator_name: string;
  address: string;
  staff_count: string | number;
  bank_name: string;
  account_no: string;
  ifsc: string;
  branch: string;
  has_building: boolean;
  has_furniture: boolean;
  contact_details: string;
  latitude: string | number;
  longitude: string | number;
  is_active: boolean;
  anchor_id: string;
}

const tabs = ['Basic Details', 'Services', 'Bank Details', 'Geo location'];


/* ---------- PAGE ---------- */
export default function AddLSCPage() {
  const router = useRouter();
  const [selectedType, setSelectedType] = useState<'SALES' | 'SERVICES' | ''>('');
  const [activeTab, setActiveTab] = useState(0);
  const [districts, setDistricts] = useState<MasterItem[]>([]);
  const [blocks, setBlocks] = useState<MasterItem[]>([]);
  const [categories, setCategories] = useState<MasterItem[]>([]);
  const [services, setServices] = useState<MasterItem[]>([]);
  const [saving, setSaving] = useState(false);
  const [loadingJurisdiction, setLoadingJurisdiction] = useState(true);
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

  const [form, setForm] = useState<LSCFormState>({
    lsc_name: '',
    date_of_establishment: '',
    district_id: '',
    block_id: '',
    village: '',
    gp: '',
    clf_code: '',
    clf_name: '',
    clf_formation_date: '',
    operator_name: '',
    address: '',
    staff_count: '',
    bank_name: '',
    account_no: '',
    ifsc: '',
    branch: '',
    has_building: false,
    has_furniture: false,
    contact_details: '',
    latitude: '',
    longitude: '',
    is_active: true,
    anchor_id: '',
  });

  const handleGetLocation = () => {
    if (!navigator.geolocation) {
      Swal.fire({
        icon: 'error',
        title: 'Oops...',
        text: 'Geolocation is not supported by your browser',
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;

        setForm(prev => ({
          ...prev,
          latitude: lat,
          longitude: lng,
        }));
      },
      (error) => {
        Swal.fire({
          icon: 'error',
          title: 'Location Error',
          text: 'Unable to retrieve location. Please allow location access.',
        });
      },
      {
        enableHighAccuracy: true, 
        timeout: 10000,
      }
    );
  };

  /* ---------- DATA LOADING ---------- */

  const loadInitialData = useCallback(async () => {
    try {
      setLoadingJurisdiction(true);

      const token = localStorage.getItem('token');

      if (!token) {
        router.push('/login');
        return;
      }

      // ✅ Call both APIs in parallel
      const [districtRes, categoryRes] = await Promise.all([
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/public/getDistrictBlockByID`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/categories/categories`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      //  Handle auth failure
      if (!districtRes.ok || !categoryRes.ok) {
        router.push('/login');
        return;
      }

      const districtData = await districtRes.json();
      const categoryData = await categoryRes.json();

      //  Set district & block
      setDistricts(districtData.district ? [districtData.district] : []);
      setBlocks(districtData.block ? [districtData.block] : []);

      setCategories(categoryData.categories || []);

      //  Set form
      setForm(prev => ({
        ...prev,
        district_id: districtData.district?.id || '',
        block_id: districtData.block?.id || '',
      }));

    } catch (err) {
      console.error("Error loading initial data:", err);
    } finally {
      setLoadingJurisdiction(false);
    }
  }, [router]);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  useEffect(() => {
    (async () => {
      const L = await import('leaflet');

      // delete (L.Icon.Default.prototype as any)._getIconUrl;

      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
      });
    })();
  }, []);


  useEffect(() => {
    if (!selectedType) return;

    const categories = dataByType[selectedType].categories;

    if (categories.length === 0) {
      setServices([]);
      return;
    }

    const loadServices = async () => {
      const token = localStorage.getItem('token');

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/public/services?categoryIds=${categories.join(',')}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await res.json();
      setServices(data || []);
    };

    loadServices();
  }, [selectedType, dataByType]);

  /* ---------- HANDLERS ---------- */
  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, type, value } = e.target;
    const isCheckbox = type === 'checkbox';

    setForm(prev => ({
      ...prev,
      [name]: isCheckbox ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const validateCurrentTab = () => {
    if (activeTab === 0) {
      if (!form.lsc_name || !form.district_id || !form.block_id || !form.clf_name || !form.clf_code || !form.clf_formation_date) {
        return 'LSC Name, District, Block, CLF Name, Code and Formation Date are mandatory.';
      }
      if (!/^\d{10,}$/.test(form.contact_details || '')) {
        return 'Invalid Contact number. It must be at least 10 digits.';
      }
    }
    if (activeTab === 1) {
      if (!selectedType) return 'Select Type (Sales/Service)';
      if (selectedCategories.length === 0) return 'Select at least one Category.';
      if (selectedServices.length === 0) return 'Select at least one Service.';
    }

    if (activeTab === 2) {
      if (!form.bank_name || !form.ifsc || !form.account_no) {
        return 'Bank Name, IFSC and Account Number are mandatory.';
      }
    }
    return null;
  };

  const nextTab = () => {
    const err = validateCurrentTab();
    if (err) {
      Swal.fire({
        icon: 'warning',
        title: 'Validation Error',
        text: err,
      });
      return;
    }
    setActiveTab(prev => prev + 1);
  };

  const prevTab = () => {
    setActiveTab(prev => Math.max(prev - 1, 0));
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem('token');

      if (!token) {
        localStorage.removeItem('token');
        router.push('/login');
        return;
      }

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/lsc/create-lsc`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`, //  VERY IMPORTANT
          },
          body: JSON.stringify({
            categories: [
              ...dataByType.SALES.categories,
              ...dataByType.SERVICES.categories,
            ],

            services: [
              ...dataByType.SALES.services,
              ...dataByType.SERVICES.services,
            ],

            lsc: {
              ...form,
              staff_count: form.staff_count ? Number(form.staff_count) : null,
              latitude: form.latitude ? Number(form.latitude) : null,
              longitude: form.longitude ? Number(form.longitude) : null,
            },
          }),
        }
      );

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.error || 'Failed to create LSC');
      }

      Swal.fire({
        icon: 'success',
        title: 'Success',
        text: 'LSC created successfully!',
        timer: 1500,
        showConfirmButton: false,
      });

      setTimeout(() => {
        router.push('/dashboard/anchor');
      }, 1200);

    } catch (err: unknown) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: err instanceof Error ? err.message : 'An unknown error occurred.',
      });
    } finally {
      setSaving(false);
    }
  };

  if (loadingJurisdiction) return <div className="p-10 text-center text-slate-500 animate-pulse">Loading...</div>;

  return (
    <div className="max-w-5xl mx-auto bg-white border rounded-lg p-6 space-y-4 shadow-sm">
      <h1 className="text-2xl font-bold text-slate-800">Add Livelihood Service Centre</h1>

      {/* PROGRESS BAR */}
      {(() => {
        const progressPercent = ((activeTab + 1) / tabs.length) * 100;

        const isFirstSectionComplete =
          form.lsc_name &&
          form.district_id &&
          form.block_id &&
          form.clf_name &&
          form.clf_code &&
          form.clf_formation_date;

        return (
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-slate-500">
              <span>Progress</span>
              <span>{Math.round(progressPercent)}%</span>
            </div>

            <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
              <div
                className={`h-2 rounded-full transition-all duration-500 ${isFirstSectionComplete ? 'bg-green-600' : 'bg-blue-600'
                  }`}
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            {/* Step labels */}
            <div className="flex justify-between text-xs mt-2">
              {tabs.map((tab, index) => (
                <div
                  key={tab}
                  className={`flex-1 text-center ${index <= activeTab
                    ? isFirstSectionComplete
                      ? 'text-green-600 font-semibold'
                      : 'text-blue-600 font-semibold'
                    : 'text-slate-400'
                    }`}
                >
                  {tab}
                </div>
              ))}
            </div>
          </div>
        );
      })()}

      <div className="flex flex-wrap border-b">
        {tabs.map((t, i) => (
          <button
            key={t}
            type="button"
            disabled={saving}
            onClick={() => setActiveTab(i)}
            className={`px-4 py-2 text-sm font-medium transition-colors ${activeTab === i ? 'border-b-2 border-blue-700 text-blue-700' : 'text-slate-500 hover:text-slate-700'}`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 min-h-[150px]">
        {activeTab === 0 && (
          <>
            <Input label="CLF Code *" name="clf_code" value={form.clf_code} onChange={handleChange} />
            <Input label="CLF Name *" name="clf_name" value={form.clf_name} onChange={handleChange} />
            <Input label="CLF Formation Date *" type="date" name="clf_formation_date" value={form.clf_formation_date} onChange={handleChange} />
            <Input label="Operator Name" name="operator_name" value={form.operator_name} onChange={handleChange} />
            <Input label="Staff Count" type="number" name="staff_count" value={form.staff_count} onChange={handleChange} />
            <Input label="LSC Name *" name="lsc_name" value={form.lsc_name} onChange={handleChange} />
            <Input label="Date of Establishment *" type="date" name="date_of_establishment" value={form.date_of_establishment} onChange={handleChange} />
            <Select label="District" name="district_id" value={form.district_id} options={districts} disabled onChange={handleChange} />
            <Select label="Block" name="block_id" value={form.block_id} options={blocks} disabled onChange={handleChange} />
            <Input label="Village" name="village" value={form.village} onChange={handleChange} />
            <Input label="GP" name="gp" value={form.gp} onChange={handleChange} />
            <Input label="Address" name="address" value={form.address} onChange={handleChange} />
            <Input label="Contact Number *" name="contact_details" value={form.contact_details} onChange={handleChange} />
            <div className="flex gap-4">
              <Checkbox label="Does LSC have a building?" name="has_building" checked={form.has_building} onChange={handleChange} />
              <Checkbox label="Does LSC have furniture?" name="has_furniture" checked={form.has_furniture} onChange={handleChange} />
            </div>
            {/* <Checkbox label="Active Status" name="is_active" checked={form.is_active} onChange={handleChange} /> */}
          </>
        )}

        {activeTab === 1 && (
          <>
            <div className="md:col-span-2 space-y-4">

              {/* TYPE */}
              <label className="block text-sm font-semibold text-slate-700">Type *</label>
              <div className="flex gap-2">
                {['SALES', 'SERVICES'].map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => {
                      setSelectedType(category as 'SALES' | 'SERVICES');
                    }}
                    className={`px-4 py-2 rounded-md text-sm font-medium border ${selectedType === category
                      ? 'bg-blue-700 text-white'
                      : 'bg-white text-slate-600'
                      }`}
                  >
                    {category}
                  </button>
                ))}
              </div>

              {/* CATEGORIES */}
              {selectedType && (
                <>
                  <label className="block text-sm font-semibold text-slate-700">Categories *</label>
                  <div className="flex flex-wrap gap-2 border rounded p-3 bg-slate-50">
                    {categories
                      .filter((cat) => cat.category === selectedType) // ✅ FIXED
                      .map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            if (!selectedType) return;

                            setDataByType(prev => {
                              const current = prev[selectedType];

                              const updatedCategories = current.categories.includes(cat.id)
                                ? current.categories.filter(id => id !== cat.id)
                                : [...current.categories, cat.id];

                              return {
                                ...prev,
                                [selectedType]: {
                                  ...current,
                                  categories: updatedCategories,
                                },
                              };
                            });
                          }}
                          className={`px-3 py-1.5 rounded-md text-xs font-medium border ${selectedCategories.includes(cat.id)
                            ? 'bg-blue-700 text-white'
                            : 'bg-white text-slate-600'
                            }`}
                        >
                          {cat.name}
                        </button>
                      ))}
                  </div>
                </>
              )}

              {/* SERVICES */}
              {selectedCategories.length > 0 && (
                <>
                  <label className="block text-sm font-semibold text-slate-700">Services *</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 border rounded p-3 max-h-48 overflow-y-auto">
                    {services.map((s) => (
                      <label key={s.id} className="flex items-center gap-2 text-sm p-1">
                        <input
                          type="checkbox"
                          checked={selectedServices.includes(s.id)}
                          onChange={(e) => {
                            if (!selectedType) return;

                            setDataByType(prev => {
                              const current = prev[selectedType];

                              const updatedServices = e.target.checked
                                ? [...current.services, s.id]
                                : current.services.filter(id => id !== s.id);

                              return {
                                ...prev,
                                [selectedType]: {
                                  ...current,
                                  services: updatedServices,
                                },
                              };
                            });
                          }}
                        />
                        {s.name}
                      </label>
                    ))}
                  </div>
                </>
              )}
            </div>
          </>
        )}

        {activeTab === 2 && (
          <>
            <Input label="Bank Name *" name="bank_name" value={form.bank_name} onChange={handleChange} />
            <Input label="Account No *" name="account_no" value={form.account_no} onChange={handleChange} />
            <Input label="IFSC *" name="ifsc" value={form.ifsc} onChange={handleChange} />
            <Input label="Branch *" name="branch" value={form.branch} onChange={handleChange} />
          </>
        )}

     {activeTab === 3 && (
  <>
    <div className="md:col-span-2 space-y-4">

      {/* BUTTONS */}
      <div className="flex gap-2">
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
            setForm(prev => ({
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

      {/* LAT LONG */}
      <div className="grid grid-cols-2 gap-2">
        <input
          type="text"
          value={form.latitude}
          placeholder="Latitude"
          readOnly
          className="border p-2 rounded"
        />
        <input
          type="text"
          value={form.longitude}
          placeholder="Longitude"
          readOnly
          className="border p-2 rounded"
        />
      </div>

      {/* MAP */}
      <LocationMap
        latitude={form.latitude}
        longitude={form.longitude}
        setForm={setForm}
      />

      <p className="text-xs text-slate-500">
        Click anywhere on the map to select location
      </p>
    </div>
  </>
)}
      </div>

      <div className="flex justify-between mt-8 pt-4 border-t">
        <button type="button" disabled={saving} onClick={activeTab === 0 ? () => router.back() : prevTab} className="border px-6 py-2 rounded text-slate-600">
          {activeTab === 0 ? 'Cancel' : 'Back'}
        </button>
        {activeTab < tabs.length - 1 ? (
          <button type="button" onClick={nextTab} className="bg-blue-700 text-white px-8 py-2 rounded">Next</button>
        ) : (
          <button type="button" onClick={handleSubmit} disabled={saving} className="bg-green-700 text-white px-10 py-2 rounded">
            {saving ? 'Creating…' : 'Create LSC'}
          </button>
        )}
      </div>
    </div>
  );
}

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

function Input({ label, ...props }: InputProps) {
  return (
    <div className="space-y-1">
      <label className="block text-xs font-semibold text-slate-500 uppercase">{label}</label>
      <input {...props} className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:ring-1 focus:ring-blue-500 outline-none disabled:bg-slate-50" />
    </div>
  );
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: MasterItem[];
}

function Select({ label, options, ...props }: SelectProps) {
  return (
    <div className="space-y-1">
      <label className="block text-xs font-semibold text-slate-500 uppercase">{label}</label>
      <select {...props} className="w-full border border-slate-300 rounded px-3 py-2 text-sm outline-none disabled:bg-slate-50">
        <option value="">Select Option</option>
        {options.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
      </select>
    </div>
  );
}

interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
}

function Checkbox({ label, ...props }: CheckboxProps) {
  return (
    <label className="flex items-center gap-2 cursor-pointer">
      <input type="checkbox" {...props} className="w-4 h-4 text-blue-600 rounded" />
      <span className="text-sm font-medium text-slate-700">{label}</span>
    </label>
  );
}

'use client';

import { useEffect, useState } from 'react';

type LSC = {
  id: string;
  lsc_name: string | { name: string };
};

type Transaction = {
  id: string;
  amount: number;
  date: string;
};

export default function LSCTransactionPage() {
  const [lscs, setLscs] = useState<LSC[]>([]);
  const [selectedLSC, setSelectedLSC] = useState('');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [amount, setAmount] = useState('');

  const renderName = (name: any) =>
    typeof name === 'object' ? name?.name : name;

  const loadLSCs = async () => {
    const token = localStorage.getItem('token');

    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/lsc/get-lscs`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    const data = await res.json();
    setLscs(data.users || data || []);
  };

  const loadTransactions = async (lscId: string) => {
    setLoading(true);

    alert("TODO")
    const token = localStorage.getItem('token');

    // setTransactions(data.transactions || []);
    setLoading(false);
  };

  useEffect(() => {
    loadLSCs();
  }, []);

  useEffect(() => {
    if (selectedLSC) loadTransactions(selectedLSC);
  }, [selectedLSC]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
       <h1 className='text-2xl font-bold text-slate-900'>Transaction Module</h1>
      {/*  Card: Select + Transaction */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-6">
        <div className="grid sm:grid-cols-16 gap-4">

          {/* LSC Dropdown */}
          <div>
            <label className="text-sm font-medium text-slate-700">
            Select LSC
            </label>
            <select
              value={selectedLSC}
              onChange={(e) => setSelectedLSC(e.target.value)}
              className="w-full mt-1 border rounded px-3 py-2 text-sm"
            >
              <option value=""> -- Select LSC -- </option>
              {lscs.map((lsc) => (
                <option key={lsc.id} value={lsc.id}>
                  {renderName(lsc.lsc_name)}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 🔷 Transactions Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 font-semibold text-slate-700">
                  Amount
                </th>
                <th className="px-6 py-4 font-semibold text-slate-700">
                  Date
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={2} className="p-10 text-center text-slate-400">
                    Loading...
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={2} className="p-10 text-center text-slate-500">
                    No transactions found
                  </td>
                </tr>
              ) : (
                transactions.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50">
                    <td className="px-6 py-4 font-medium text-slate-900">
                      ₹{t.amount}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {t.date}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
'use client';

import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';

type LSC = {
  id: string;
  lsc_name: string | { name: string };
};

type Transaction = {
  id: string;
  amount: number;
  date: string;
  received_from?: string;
};

export default function LSCTransactionPage() {
  const [lscs, setLscs] = useState<LSC[]>([]);
  const [selectedLSC, setSelectedLSC] = useState('');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [fundSources, setFundSources] = useState<any[]>([]);

  const [showModal, setShowModal] = useState(false);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState('');
  const [receivedFrom, setReceivedFrom] = useState('');

  const renderName = (name: any) =>
    typeof name === 'object' ? name?.name : name;

  // 🔷 Load LSCs
  const loadLSCs = async () => {
    try {
      const token = localStorage.getItem('token');

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/lsc/get-lscs`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await res.json();
      const allLSCs = data.users || data || [];

      const approvedLSCs = allLSCs.filter(
        (lsc: any) =>
          lsc.block_status === 'APPROVED' &&
          lsc.district_status === 'APPROVED' &&
          lsc.state_status === 'APPROVED'
      );

      setLscs(approvedLSCs);
    } catch (err) {
      console.error(err);
    }
  };

  // 🔷 Load Transactions
  const loadTransactions = async (lscId: string) => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/transactions/${lscId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      const data = await res.json();
      setTransactions(data.transactions || data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadFundSources = async () => {
    const token = localStorage.getItem('token');

    const res = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL}/api/funds/funds-sources`,
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );

    const data = await res.json();
    console.log('Fund Sources:', data.fundsSources || data);
    setFundSources(data.fundsSources || data || []);
  };

  useEffect(() => {
    loadLSCs();
    loadFundSources();
  }, []);

  // 🔷 Add Funds
  const handleAddFunds = async () => {
    try {
      if (!selectedLSC || !amount || !date || !receivedFrom) {
        Swal.fire({
          icon: 'warning',
          title: 'Incomplete Form',
          text: 'Please fill all fields',
          confirmButtonColor: '#2563eb',
        });
        return;
      }

      const token = localStorage.getItem('token');

      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/funds/add-funds`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            lsc_id: selectedLSC,
            amount: Number(amount),
            date,
            funds_source_id: receivedFrom,
          }),
        }
      );

      const data = await res.json();
      if (!res.ok) throw new Error(data.message);

      Swal.fire({
      icon: 'success',
      title: 'Success',
      text: 'Funds added successfully',
      confirmButtonColor: '#16a34a',
      timer: 2000,
      showConfirmButton: false,
    });

      loadTransactions(selectedLSC);

      setShowModal(false);
      setAmount('');
      setDate('');
      setReceivedFrom('');
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: err.message,
        confirmButtonColor: '#2563eb',
      });
    }
  };

  useEffect(() => {
    loadLSCs();
  }, []);

  useEffect(() => {
    if (selectedLSC) loadTransactions(selectedLSC);
  }, [selectedLSC]);

  const totalFunds = transactions.reduce(
    (sum, t) => sum + (t.amount || 0),
    0
  );

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-6">

      {/* 🔷 HEADER */}
      <div className="bg-white border rounded-xl shadow-sm p-6 flex justify-between items-center">
        <div>
          <h1 className="text-xl font-semibold text-slate-800">
            LSC Funds Management
          </h1>
          <p className="text-sm text-slate-500">
            Track and manage funds received by LSCs
          </p>
        </div>

        <button
          onClick={() => {
            if (!selectedLSC) {
              Swal.fire({
                icon: 'info',
                title: 'Select LSC',
                text: 'Please select an LSC first',
                confirmButtonColor: '#2563eb',
              });
              return;
            }
            setShowModal(true);
          }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded shadow-sm"
        >
          + Add Funds
        </button>
      </div>

      {/* 🔷 FILTER */}
      <div className="bg-white border rounded-xl shadow-sm p-6">
        <label className="text-sm font-medium text-slate-700">
          Select LSC
        </label>
        <select
          value={selectedLSC}
          onChange={(e) => setSelectedLSC(e.target.value)}
          className="w-full max-w-md mt-2 border rounded px-3 py-2 text-sm"
        >
          <option value="">-- Select LSC --</option>
          {lscs.map((lsc) => (
            <option key={lsc.id} value={lsc.id}>
              {renderName(lsc.lsc_name)}
            </option>
          ))}
        </select>
      </div>

      {/* 🔷 SUMMARY */}
      {selectedLSC && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border rounded-xl p-5 shadow-sm">
            <p className="text-sm text-slate-500">Total Funds</p>
            <h2 className="text-2xl font-semibold text-slate-800 mt-1">
              ₹{totalFunds}
            </h2>
          </div>

          {/* <div className="bg-white border rounded-xl p-5 shadow-sm">
            <p className="text-sm text-slate-500">Transactions</p>
            <h2 className="text-2xl font-semibold text-slate-800 mt-1">
              {transactions.length}
            </h2>
          </div> */}

          <div className="bg-white border rounded-xl p-5 shadow-sm">
            <p className="text-sm text-slate-500">Last Received</p>
            <h2 className="text-lg text-slate-800 mt-1">
              {transactions[0]?.date || '—'}
            </h2>
          </div>

        </div>
      )}

      {/* 🔷 TABLE */}
      {!selectedLSC ? (
        <div className="bg-white border rounded-xl p-10 text-center text-slate-500 shadow-sm">
          Please select an LSC to view funds
        </div>
      ) : (
        <div className="bg-white border rounded-xl shadow-sm overflow-hidden">

          <div className="px-6 py-4 border-b bg-slate-50">
            <h3 className="text-sm font-medium text-slate-700">
              Fund Transactions
            </h3>
          </div>

          <table className="w-full text-sm">
            <thead className="bg-slate-100">
              <tr>
                <th className="px-6 py-3 text-left">Amount</th>
                <th className="px-6 py-3 text-left">Source</th>
                <th className="px-6 py-3 text-left">Date</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={3} className="p-10 text-center">
                    Loading...
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={3} className="p-10 text-center">
                    No funds found
                  </td>
                </tr>
              ) : (
                transactions.map((t) => (
                  <tr key={t.id} className="border-t hover:bg-slate-50">
                    <td className="px-6 py-4 font-medium">
                      ₹{t.amount}
                    </td>
                    <td className="px-6 py-4">
                      {t.received_from}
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
      )}

      {/* 🔷 MODAL */}
      {showModal && (() => {
        const selectedLscData = lscs.find(l => l.id === selectedLSC);

        return (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
            <div className="bg-white w-[420px] rounded-lg shadow-lg p-6 space-y-5">

              {/* 🔷 TITLE */}
              <h2 className="text-lg font-semibold text-slate-800">
                Add Funds
              </h2>

              {/* 🔷 LSC NAME */}
              <div>
                <label className="text-sm text-slate-600">LSC Name</label>
                <input
                  type="text"
                  value={renderName(selectedLscData?.lsc_name || '')}
                  disabled
                  className="w-full border px-3 py-2 rounded mt-1 bg-slate-100 text-slate-700"
                />
              </div>

              {/* 🔷 FUND SOURCE (FROM API) */}
              <div>
                <label className="text-sm text-slate-600">Fund Source</label>
                <select
                  value={receivedFrom}
                  onChange={(e) => setReceivedFrom(e.target.value)}
                  className="w-full border px-3 py-2 rounded mt-1"
                >
                  <option value="">-- Select Source --</option>

                  {fundSources.map((source: any) => (
                    <option key={source.id} value={source.id}>
                      {source.source_name}
                    </option>
                  ))}
                </select>
              </div>

              {/* 🔷 AMOUNT */}
              <div>
                <label className="text-sm text-slate-600">Amount</label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full border px-3 py-2 rounded mt-1"
                />
              </div>

              {/* 🔷 RECEIVED DATE */}
              <div>
                <label className="text-sm text-slate-600">Received Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full border px-3 py-2 rounded mt-1"
                />
              </div>

              {/* 🔷 ACTION BUTTONS */}
              <div className="flex justify-end gap-2 pt-3">
                <button
                  onClick={() => setShowModal(false)}
                  className="border px-4 py-2 rounded text-slate-700"
                >
                  Cancel
                </button>

                <button
                  onClick={handleAddFunds}
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded"
                >
                  Save
                </button>
              </div>

            </div>
          </div>
        );
      })()}

    </div>
  );
}
'use client';

import { useState } from 'react';
import * as XLSX from 'xlsx';
import Swal from 'sweetalert2';

type ReportType = 'users' | 'lscs' | 'funds' | 'categories_services' | 'Sales';

export default function AdminReportsPage() {
  const [selectedReport, setSelectedReport] = useState<ReportType | null>(null);

  /* ---------------- DOWNLOAD EXCEL ---------------- */
  const downloadExcel = async () => {
    try {
      // TODO: Replace with API call
      const mockData = [
        {
          Date: '2026-04-01',
          LSC: 'LSC A',
          Service: 'Soil Testing',
          Beneficiary: 'John',
          Amount: 200,
        },
        {
          Date: '2026-04-02',
          LSC: 'LSC B',
          Service: 'Training',
          Beneficiary: 'Mary',
          Amount: 300,
        },
      ];

      const worksheet = XLSX.utils.json_to_sheet(mockData);
      const workbook = XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        getReportTitle(selectedReport!)
      );

      XLSX.writeFile(workbook, `${selectedReport}_report.xlsx`);

      Swal.fire('Success', 'Excel downloaded', 'success');
      setSelectedReport(null);

    } catch (err) {
      console.error(err);
      Swal.fire('Error', 'Download failed', 'error');
    }
  };

  return (
    <div className="p-6 space-y-6">

      <h1 className="text-2xl font-bold text-slate-800">
        Reports & Analytics
      </h1>

      {/* REPORT CARDS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

        <ReportCard
          title="Users Report"
          desc="Download users Data"
          onClick={() => setSelectedReport('users')}
        />

        <ReportCard
          title="LSCs Report"
          desc="Download LSC Data" 
          onClick={() => setSelectedReport('lscs')}
        />

        <ReportCard
          title="Funds  Report"
          desc="Download all funds Data"
          onClick={() => setSelectedReport('funds')}
        />

      </div>

      {/* MODAL */}
      {selectedReport && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">

          <div className="bg-white rounded-lg shadow-lg w-full max-w-sm p-6 space-y-4 text-center">

            <h2 className="text-lg font-semibold">
              {getReportTitle(selectedReport)}
            </h2>

            <p className="text-sm text-gray-500">
              Click below to download Excel report
            </p>

            <div className="flex justify-center gap-3 pt-4">
              <button
                onClick={() => setSelectedReport(null)}
                className="border px-4 py-2 rounded"
              >
                Cancel
              </button>

              <button
                onClick={downloadExcel}
                className="bg-green-600 text-white px-4 py-2 rounded"
              >
                Download Excel
              </button>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}

/* CARD */
function ReportCard({
  title,
  desc,
  onClick,
}: {
  title: string;
  desc: string;
  onClick: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className="cursor-pointer bg-white border rounded-xl p-6 shadow-sm hover:shadow-md transition hover:-translate-y-1"
    >
      <h3 className="text-lg font-semibold text-slate-800">{title}</h3>
      <p className="text-sm text-slate-500 mt-2">{desc}</p>
    </div>
  );
}

/* TITLE HELPER */
function getReportTitle(type: ReportType) {
  switch (type) {
    case 'users':
      return 'Users Report';
    case 'lscs':
      return 'LSCs Report';
    case 'funds':
      return 'Funds Report';
    case 'categories_services':
      return 'Categories and Services Report';
    case 'Sales':
      return 'Sales Report';
    default:
      return '';
  }
}
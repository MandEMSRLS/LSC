'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';

export default function UserManagementPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-start gap-4">
        <h1 className="text-2xl font-semibold text-gray-900">LSC Report</h1>
      </div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      </div>
    </div>
  );
}
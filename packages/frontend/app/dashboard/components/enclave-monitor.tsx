'use client';

import { useQuery } from '@tanstack/react-query';

interface EnclaveMonitorProps {
  enclaveUrl: string;
}

export function EnclaveMonitor({ enclaveUrl }: EnclaveMonitorProps) {
  const { data: attestation, isLoading } = useQuery({
    queryKey: ['enclave-attestation', enclaveUrl],
    queryFn: async () => {
      const response = await fetch(`${enclaveUrl}/get_attestation`);
      if (!response.ok) {
        throw new Error('Failed to fetch attestation');
      }
      return response.json();
    },
    refetchInterval: 30000,
    enabled: !!enclaveUrl,
  });

  if (isLoading) {
    return (
      <div className="p-4 border border-gray-300 dark:border-green-400 rounded-lg">
        <div className="text-sm text-gray-500 dark:text-green-600 mb-2">Enclave Status</div>
        <div className="h-4 w-32 bg-gray-200 dark:bg-gray-800 rounded animate-pulse" />
      </div>
    );
  }

  return (
    <div className="p-4 border border-gray-300 dark:border-green-400 rounded-lg">
      <h3 className="text-lg font-semibold mb-4">Enclave Status</h3>
      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-500 dark:text-green-600">PCR0:</span>
          <span className="font-mono text-xs">{attestation?.pcr0 || 'N/A'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500 dark:text-green-600">PCR1:</span>
          <span className="font-mono text-xs">{attestation?.pcr1 || 'N/A'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500 dark:text-green-600">PCR2:</span>
          <span className="font-mono text-xs">{attestation?.pcr2 || 'N/A'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500 dark:text-green-600">Status:</span>
          <span
            className={attestation?.verified ? 'text-green-500' : 'text-yellow-500'}
          >
            {attestation?.verified ? 'Verified' : 'Unverified'}
          </span>
        </div>
      </div>
    </div>
  );
}


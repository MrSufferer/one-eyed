'use client';

import { useSuiClient } from '@mysten/dapp-kit';
import { useQuery } from '@tanstack/react-query';
import { formatBalance } from '@mysten/sui/utils';
import NumberFlow from '@number-flow/react';

const LOW_BALANCE_THRESHOLD = 0.1; // SUI

const balanceFormat = {
  minimumFractionDigits: 4,
  maximumFractionDigits: 4,
  useGrouping: true,
} as const;

interface BalanceDisplayProps {
  projectId: string;
}

export function BalanceDisplay({ projectId }: BalanceDisplayProps) {
  const suiClient = useSuiClient();

  const { data: balance, isLoading } = useQuery({
    queryKey: ['sui-balance', projectId],
    queryFn: async () => {
      const project = await suiClient.getObject({
        id: projectId,
        options: { showContent: true },
      });

      if (!project.data?.content || !('fields' in project.data.content)) {
        return 0;
      }

      const fields = project.data.content.fields as Record<string, any>;
      const owner = typeof fields.owner === 'string' ? fields.owner : '';

      if (!owner) {
        return 0;
      }

      const coins = await suiClient.getCoins({
        owner,
      });

      const totalBalance = coins.data.reduce((sum, coin) => {
        return sum + BigInt(coin.balance || 0);
      }, 0n);

      return parseFloat(formatBalance(totalBalance, 9));
    },
    refetchInterval: 5000,
    enabled: !!projectId,
  });

  const balanceValue = balance || 0;
  const isLowBalance = balanceValue < LOW_BALANCE_THRESHOLD;

  return (
    <div className="p-4 border border-gray-300 dark:border-green-400 rounded-lg">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm text-gray-500 dark:text-green-600 mb-1">Project Balance</div>
          <div className="flex items-center gap-1">
            {isLowBalance && !isLoading && (
              <div title="Low balance">
                <svg
                  className="w-4 h-4 text-yellow-500"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                  />
                </svg>
              </div>
            )}
            {isLoading ? (
              <div className="h-4 w-20 bg-gray-200 dark:bg-gray-800 rounded animate-pulse" />
            ) : (
              <span
                className={`text-lg font-semibold flex items-center gap-1 ${isLowBalance ? 'text-yellow-500' : 'text-gray-900 dark:text-green-400'
                  }`}
              >
                <NumberFlow
                  value={balanceValue}
                  format={balanceFormat}
                  className="tabular-nums slashed-zero"
                />{' '}
                SUI
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

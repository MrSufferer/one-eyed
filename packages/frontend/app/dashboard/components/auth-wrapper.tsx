'use client';

import { useAuth } from '@/app/providers';
import { useCurrentAccount, ConnectButton } from '@mysten/dapp-kit';
import { Terminal } from '../../components/terminal';
import { CommandLine } from './command-line';

function DashboardContent({ children }: { children: React.ReactNode }) {
  const account = useCurrentAccount();
  const { isLoading } = useAuth();

  if (isLoading) {
    return (
      <Terminal>
        <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4">
          <div className="text-lg font-mono animate-pulse">
            {isLoading && 'Authenticating...'}
          </div>
        </div>
      </Terminal>
    );
  }

  if (!account) {
    return (
      <Terminal>
        <div className="flex flex-col items-center justify-center min-h-[50vh] space-y-4">
          <div className="text-lg font-mono mb-4">Log in to access the dashboard</div>
          <ConnectButton />
        </div>
      </Terminal>
    );
  }

  return (
    <Terminal>
      <div className="flex flex-col">
        <main className="flex-grow p-4 mb-4">{children}</main>
        <CommandLine />
      </div>
    </Terminal>
  );
}

export function AuthWrapper({ children }: { children: React.ReactNode }) {
  return <DashboardContent>{children}</DashboardContent>;
}

'use client';

import { ThemeProvider, useTheme } from 'next-themes';

import { suiConfig } from '@/config/sui';

import { SuiClientProvider, WalletProvider, useCurrentAccount, useSignPersonalMessage } from '@mysten/dapp-kit';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { toB64 } from '@mysten/sui/utils';

import { AUTH_ID_LOCALSTORAGE_KEY, AUTH_KEY_LOCALSTORAGE_KEY } from '@/lib/api';
import { toast } from 'sonner';

type AuthContextType = {
  authToken: string | undefined;
  isLoading: boolean;
  setAuthToken: (authToken: string | undefined) => void;
  logout: () => void;
};

const AuthContext = createContext<AuthContextType>({
  authToken: undefined,
  isLoading: true,
  setAuthToken: () => { },
  logout: () => { },
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [authToken, setAuthToken] = useState<string>();
  const account = useCurrentAccount();
  const { mutate: signMessage, isPending: signMessageIsPending, error: signMessageError } = useSignPersonalMessage();

  const clearAuthState = useCallback(() => {
    setAuthToken(undefined);
    window.localStorage.removeItem(AUTH_KEY_LOCALSTORAGE_KEY);
    window.localStorage.removeItem(AUTH_ID_LOCALSTORAGE_KEY);
  }, []);

  useEffect(() => {
    const tokenFromLocalStorage = window?.localStorage?.getItem(AUTH_KEY_LOCALSTORAGE_KEY);
    if (tokenFromLocalStorage) setAuthToken(tokenFromLocalStorage);
    setMounted(true);
  }, []);

  useEffect(() => {
    if (account && !authToken) {
      const message = new TextEncoder().encode('You are logging into SecretAgent.sh');
      signMessage(
        { message },
        {
          onSuccess: (result) => {
            const token = toB64(result.signature);
            setAuthToken(token);
            window.localStorage.setItem(AUTH_KEY_LOCALSTORAGE_KEY, token);
            window.localStorage.setItem(AUTH_ID_LOCALSTORAGE_KEY, account.address);
            toast.success('Successfully authenticated');
          },
          onError: (error) => {
            toast.error('Failed to authenticate: ' + (error as Error).message);
          },
        }
      );
    }
  }, [account, authToken, signMessage]);

  useEffect(() => {
    if (!account && authToken) {
      clearAuthState();
    }
  }, [account, authToken, clearAuthState]);

  const handleLogout = useCallback(() => {
    clearAuthState();
    toast.success('Logged out successfully');
  }, [clearAuthState]);

  if (!mounted) {
    return null;
  }

  return (
    <AuthContext.Provider
      value={{
        authToken,
        setAuthToken,
        logout: handleLogout,
        isLoading: signMessageIsPending || !mounted,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

const queryClient = new QueryClient({});

function ProvidersInner(props: { children: ReactNode }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return null;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <SuiClientProvider networks={suiConfig.networks}>
        <WalletProvider>
          <AuthProvider>{props.children}</AuthProvider>
        </WalletProvider>
      </SuiClientProvider>
    </QueryClientProvider>
  );
}

export function Providers(props: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <ProvidersInner {...props} />
    </ThemeProvider>
  );
}

import { useMutation } from '@tanstack/react-query';

export function useRegisterEnclave() {
  return useMutation({
    mutationFn: async ({
      name,
      url,
      pcrs,
    }: {
      name: string;
      url: string;
      pcrs: [string, string, string];
    }) => {
      // TODO: Implement enclave registration with Nautilus SDK
      // For now, return a mock response
      return {
        id: '0x' + Array(64).fill(0).join(''),
        name,
        url,
        pcrs,
      };
    },
  });
}


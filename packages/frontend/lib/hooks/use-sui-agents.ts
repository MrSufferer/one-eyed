import { useSignAndExecuteTransaction, useSuiClient } from '@mysten/dapp-kit';
import { Transaction } from '@mysten/sui/transactions';
import { useMutation, useQuery } from '@tanstack/react-query';
import { PACKAGE_ID } from '@/config/sui';

export function useCreateSuiAgent() {
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction();

  return useMutation({
    mutationFn: async ({
      projectId,
      agentAddress,
      label,
    }: {
      projectId: string;
      agentAddress: string;
      label: string;
    }) => {
      const tx = new Transaction();
      tx.moveCall({
        target: `${PACKAGE_ID}::agent::create`,
        arguments: [
          tx.pure.id(projectId),
          tx.pure.address(agentAddress),
          tx.pure.string(label),
        ],
      });

      return await signAndExecute({ transaction: tx });
    },
  });
}

export function useUpdateAgentStatus() {
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction();

  return useMutation({
    mutationFn: async ({
      agentId,
      status,
    }: {
      agentId: string;
      status: 'enabled' | 'paused' | 'disabled';
    }) => {
      const tx = new Transaction();
      const functionName =
        status === 'enabled' ? 'approve' : status === 'paused' ? 'pause' : 'disable';
      tx.moveCall({
        target: `${PACKAGE_ID}::agent::${functionName}`,
        arguments: [tx.pure.id(agentId)],
      });

      return await signAndExecute({ transaction: tx });
    },
  });
}

export function useSuiAgents(projectId: string | undefined) {
  const suiClient = useSuiClient();

  return useQuery({
    queryKey: ['sui-agents', projectId],
    queryFn: async () => {
      if (!projectId) return [];

      const objects = await suiClient.getOwnedObjects({
        filter: { StructType: `${PACKAGE_ID}::agent::Agent` },
        options: { showContent: true },
      });

      return objects.data
        .filter((obj) => {
          const content = obj.data?.content;
          if (content && 'fields' in content) {
            const fields = content.fields as Record<string, any>;
            return fields.project_id === projectId;
          }
          return false;
        })
        .map((obj) => {
          const content = obj.data?.content;
          if (content && 'fields' in content) {
            const fields = content.fields as Record<string, any>;
            const statusMap: Record<number, 'pending' | 'enabled' | 'paused' | 'disabled'> = {
              0: 'pending',
              1: 'enabled',
              2: 'paused',
              3: 'disabled',
            };
            return {
              id: obj.data?.objectId || '',
              projectId: fields.project_id || '',
              agentAddress: fields.agent_address || '',
              label: typeof fields.label === 'string' ? fields.label : '',
              status: statusMap[fields.status as number] || 'pending',
              createdAt: fields.created_at || '',
            };
          }
          return null;
        })
        .filter((agent): agent is NonNullable<typeof agent> => agent !== null);
    },
    enabled: !!projectId,
  });
}


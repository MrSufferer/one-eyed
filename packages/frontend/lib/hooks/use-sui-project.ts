import { useSignAndExecuteTransaction, useSuiClient } from '@mysten/dapp-kit';
import { Transaction } from '@mysten/sui/transactions';
import { useMutation, useQuery } from '@tanstack/react-query';
import { PACKAGE_ID } from '@/config/sui';

export function useCreateSuiProject() {
  const { mutateAsync: signAndExecute } = useSignAndExecuteTransaction();

  return useMutation({
    mutationFn: async ({
      name,
      enclaveConfigId,
      keyIds,
    }: {
      name: string;
      enclaveConfigId: string;
      keyIds: string[];
    }) => {
      const tx = new Transaction();
      tx.moveCall({
        target: `${PACKAGE_ID}::project::create`,
        arguments: [
          tx.pure.string(name),
          tx.pure.id(enclaveConfigId),
          tx.pure.vector('string', keyIds),
        ],
      });

      const result = await signAndExecute({ transaction: tx });
      return result;
    },
  });
}

export function useSuiProjects(ownerAddress: string | undefined) {
  const suiClient = useSuiClient();

  return useQuery({
    queryKey: ['sui-projects', ownerAddress],
    queryFn: async () => {
      if (!ownerAddress) return [];

      const objects = await suiClient.getOwnedObjects({
        owner: ownerAddress,
        filter: { StructType: `${PACKAGE_ID}::project::Project` },
        options: { showContent: true },
      });

      return objects.data.map((obj) => {
        const content = obj.data?.content;
        if (content && 'fields' in content) {
          const fields = content.fields as Record<string, any>;
          return {
            id: obj.data?.objectId || '',
            name: typeof fields.name === 'string' ? fields.name : '',
            owner: ownerAddress,
            enclaveConfig: fields.enclave_config || '',
            keyIds: Array.isArray(fields.key_ids) ? fields.key_ids : [],
            createdAt: fields.created_at || '',
          };
        }
        return {
          id: obj.data?.objectId || '',
          name: '',
          owner: ownerAddress,
          enclaveConfig: '',
          keyIds: [],
          createdAt: '',
        };
      });
    },
    enabled: !!ownerAddress,
  });
}

export function useSuiProject(projectId: string | undefined) {
  const suiClient = useSuiClient();

  return useQuery({
    queryKey: ['sui-project', projectId],
    queryFn: async () => {
      if (!projectId) return null;

      const object = await suiClient.getObject({
        id: projectId,
        options: { showContent: true },
      });

      if (!object.data?.content || !('fields' in object.data.content)) {
        return null;
      }

      const fields = object.data.content.fields as Record<string, any>;
      return {
        id: projectId,
        name: typeof fields.name === 'string' ? fields.name : '',
        owner: typeof fields.owner === 'string' ? fields.owner : '',
        enclaveConfig: fields.enclave_config || '',
        keyIds: Array.isArray(fields.key_ids) ? fields.key_ids : [],
        createdAt: fields.created_at || '',
      };
    },
    enabled: !!projectId,
  });
}


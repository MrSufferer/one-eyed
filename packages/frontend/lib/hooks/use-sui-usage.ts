import { useSuiClient } from '@mysten/dapp-kit';
import { useQuery } from '@tanstack/react-query';
import { PACKAGE_ID } from '@/config/sui';

export function useSuiUsage(projectId: string | undefined) {
  const suiClient = useSuiClient();

  return useQuery({
    queryKey: ['sui-usage', projectId],
    queryFn: async () => {
      if (!projectId) return [];

      const events = await suiClient.queryEvents({
        query: { MoveModule: { package: PACKAGE_ID, module: 'billing' } },
        filter: { ProjectId: projectId },
      });

      return events.data.map((event) => ({
        timestamp: event.timestampMs || 0,
        cost: (event.parsedJson as any)?.cost_sui || 0,
        requestType: (event.parsedJson as any)?.request_type || 0,
        agentId: (event.parsedJson as any)?.agent_id || '',
      }));
    },
    enabled: !!projectId,
    refetchInterval: 30000,
  });
}


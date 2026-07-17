import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import { queryKeys } from '../../../lib/queryKeys';
import { listSystemSettings, updateSystemSetting } from '../services/settingsService';

export function useSystemSettings() {
  return useQuery({
    queryKey: queryKeys.settings.all,
    queryFn: listSystemSettings,
  });
}

export function useSystemSettingMutations() {
  const queryClient = useQueryClient();

  return {
    update: useMutation({
      mutationFn: updateSystemSetting,
      onSuccess: async () => {
        message.success('Setting updated.');
        await queryClient.invalidateQueries({ queryKey: queryKeys.settings.all });
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to update setting.'),
    }),
  };
}

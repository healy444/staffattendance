import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import { queryKeys } from '../../../lib/queryKeys';
import type { ProfileFilters } from '../../../types/auth';
import { createProfile, listProfiles, updateProfile } from '../services/userService';
import type { ProfileFormValues } from '../validation/userSchemas';

export function useProfiles(filters: ProfileFilters) {
  return useQuery({
    queryKey: queryKeys.users.list(filters),
    queryFn: () => listProfiles(filters),
  });
}

export function useProfileMutations() {
  const queryClient = useQueryClient();

  const invalidateProfiles = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.users.all });
  };

  return {
    create: useMutation({
      mutationFn: createProfile,
      onSuccess: async () => {
        message.success('User profile created.');
        await invalidateProfiles();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to create user profile.'),
    }),
    update: useMutation({
      mutationFn: ({ id, values }: { id: string; values: ProfileFormValues }) => updateProfile(id, values),
      onSuccess: async () => {
        message.success('User profile updated.');
        await invalidateProfiles();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to update user profile.'),
    }),
  };
}

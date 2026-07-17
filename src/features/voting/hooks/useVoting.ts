import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import { queryKeys } from '../../../lib/queryKeys';
import {
  addVotingCandidate,
  cancelVotingCategory,
  createVotingCategory,
  generateEventVotingPins,
  listVotingCandidates,
  listVotingCategories,
  listVotingResults,
  removeVotingCandidate,
  searchPresentEmployeesForEvent,
  submitPublicVote,
  updateVotingCategory,
  uploadVotingCandidatePhoto,
  verifyVoterAccess,
} from '../services/votingService';
import type { VotingCategoryFormValues } from '../validation/votingSchemas';

export function useVotingCategories(eventId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.voting.categories(eventId ?? ''),
    queryFn: () => listVotingCategories(eventId!),
    enabled: Boolean(eventId),
  });
}

export function useVotingCandidates(categoryId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.voting.candidates(categoryId ?? ''),
    queryFn: () => listVotingCandidates(categoryId!),
    enabled: Boolean(categoryId),
  });
}

export function usePresentEmployeeSearch(eventId: string | undefined, search: string) {
  return useQuery({
    queryKey: queryKeys.voting.presentEmployees(eventId ?? '', search),
    queryFn: () => searchPresentEmployeesForEvent(eventId!, search),
    enabled: Boolean(eventId),
  });
}

export function useVotingResults(eventId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.voting.results(eventId ?? ''),
    queryFn: () => listVotingResults(eventId!),
    enabled: Boolean(eventId),
  });
}

export function useVotingCategoryMutations(eventId: string | undefined) {
  const queryClient = useQueryClient();

  const invalidateCategories = async () => {
    if (eventId) {
      await queryClient.invalidateQueries({ queryKey: queryKeys.voting.categories(eventId) });
      await queryClient.invalidateQueries({ queryKey: queryKeys.voting.results(eventId) });
    }
  };

  return {
    create: useMutation({
      mutationFn: ({ userId, values }: { userId: string; values: VotingCategoryFormValues }) =>
        createVotingCategory(eventId!, userId, values),
      onSuccess: async () => {
        message.success('Voting category created.');
        await invalidateCategories();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to create voting category.'),
    }),
    update: useMutation({
      mutationFn: ({ categoryId, values }: { categoryId: string; values: VotingCategoryFormValues }) =>
        updateVotingCategory(categoryId, values),
      onSuccess: async () => {
        message.success('Voting category updated.');
        await invalidateCategories();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to update voting category.'),
    }),
    cancel: useMutation({
      mutationFn: cancelVotingCategory,
      onSuccess: async () => {
        message.success('Voting category cancelled.');
        await invalidateCategories();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to cancel voting category.'),
    }),
    generatePins: useMutation({
      mutationFn: ({ oneTime }: { oneTime: boolean }) => generateEventVotingPins(eventId!, oneTime),
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to generate voting PINs.'),
    }),
  };
}

export function useVotingCandidateMutations(eventId: string | undefined, categoryId: string | undefined) {
  const queryClient = useQueryClient();

  const invalidateCandidates = async () => {
    if (categoryId) {
      await queryClient.invalidateQueries({ queryKey: queryKeys.voting.candidates(categoryId) });
    }
    if (eventId) {
      await queryClient.invalidateQueries({ queryKey: queryKeys.voting.results(eventId) });
    }
  };

  return {
    add: useMutation({
      mutationFn: ({ employeeId, userId, candidateNumber }: { employeeId: string; userId: string; candidateNumber?: string | null }) =>
        addVotingCandidate({ categoryId: categoryId!, employeeId, userId, candidateNumber }),
      onSuccess: async () => {
        message.success('Candidate added.');
        await invalidateCandidates();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to add candidate.'),
    }),
    remove: useMutation({
      mutationFn: removeVotingCandidate,
      onSuccess: async () => {
        message.success('Candidate removed.');
        await invalidateCandidates();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to remove candidate.'),
    }),
    uploadPhoto: useMutation({
      mutationFn: ({ candidateId, file }: { candidateId: string; file: File }) =>
        uploadVotingCandidatePhoto({ categoryId: categoryId!, candidateId, file }),
      onSuccess: async () => {
        message.success('Candidate photo uploaded.');
        await invalidateCandidates();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to upload candidate photo.'),
    }),
  };
}

export function usePublicVotingMutations() {
  return {
    verify: useMutation({
      mutationFn: verifyVoterAccess,
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to verify voter.'),
    }),
    submit: useMutation({
      mutationFn: submitPublicVote,
      onSuccess: () => message.success('Vote submitted.'),
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to submit vote.'),
    }),
  };
}

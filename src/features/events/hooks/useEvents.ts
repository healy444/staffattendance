import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import { queryKeys } from '../../../lib/queryKeys';
import type { EventFilters } from '../../../types/event';
import { bestEffortAudit } from '../../audit/services/auditService';
import type { EventFormValues } from '../validation/eventSchemas';
import {
  addEventEligibleBranch,
  addEventUserAssignment,
  archiveEvent,
  createEvent,
  duplicateEvent,
  getEvent,
  listEventEligibleBranches,
  listEvents,
  listEventUserAssignments,
  removeEventEligibleBranch,
  removeEventUserAssignment,
  updateEvent,
} from '../services/eventService';

export function useEvents(filters: EventFilters) {
  return useQuery({
    queryKey: queryKeys.events.list(filters),
    queryFn: () => listEvents(filters),
  });
}

export function useEventDetail(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.events.detail(id ?? ''),
    queryFn: () => getEvent(id!),
    enabled: Boolean(id),
  });
}

export function useEventEligibleBranches(eventId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.events.eligibleBranches(eventId ?? ''),
    queryFn: () => listEventEligibleBranches(eventId!),
    enabled: Boolean(eventId),
  });
}

export function useEventUserAssignments(eventId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.events.assignments(eventId ?? ''),
    queryFn: () => listEventUserAssignments(eventId!),
    enabled: Boolean(eventId),
  });
}

export function useEventMutations() {
  const queryClient = useQueryClient();

  const invalidateEvents = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.events.all });
  };

  return {
    create: useMutation({
      mutationFn: ({ values, userId }: { values: EventFormValues; userId: string }) => createEvent(values, userId),
      onSuccess: async (event) => {
        message.success('Event created.');
        void bestEffortAudit({
          action: 'event_creation',
          entityType: 'event',
          entityId: event.id,
          reason: 'Event created.',
          newValues: { event_code: event.event_code, title: event.title, status: event.status },
        });
        await invalidateEvents();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to create event.'),
    }),
    update: useMutation({
      mutationFn: ({ id, values }: { id: string; values: EventFormValues }) => updateEvent(id, values),
      onSuccess: async (event, variables) => {
        message.success('Event updated.');
        void bestEffortAudit({
          action: 'event_update',
          entityType: 'event',
          entityId: variables.id,
          reason: 'Event updated.',
          newValues: { event_code: event.event_code, title: event.title, status: event.status },
        });
        await invalidateEvents();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to update event.'),
    }),
    duplicate: useMutation({
      mutationFn: ({ id, userId }: { id: string; userId: string }) => duplicateEvent(id, userId),
      onSuccess: async (event) => {
        message.success('Event duplicated.');
        void bestEffortAudit({
          action: 'event_creation',
          entityType: 'event',
          entityId: event.id,
          reason: 'Event duplicated.',
          newValues: { event_code: event.event_code, title: event.title, status: event.status },
        });
        await invalidateEvents();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to duplicate event.'),
    }),
    archive: useMutation({
      mutationFn: archiveEvent,
      onSuccess: async (event) => {
        message.success('Event archived.');
        void bestEffortAudit({
          action: 'event_cancellation',
          entityType: 'event',
          entityId: event.id,
          reason: 'Event archived.',
          newValues: { event_code: event.event_code, title: event.title, status: event.status },
        });
        await invalidateEvents();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to archive event.'),
    }),
  };
}

export function useEventConfigurationMutations(eventId: string | undefined) {
  const queryClient = useQueryClient();

  const invalidateConfiguration = async () => {
    if (!eventId) return;
    await queryClient.invalidateQueries({ queryKey: queryKeys.events.eligibleBranches(eventId) });
    await queryClient.invalidateQueries({ queryKey: queryKeys.events.assignments(eventId) });
  };

  return {
    addBranch: useMutation({
      mutationFn: (branch: string) => addEventEligibleBranch(eventId!, branch),
      onSuccess: async () => {
        message.success('Eligible branch added.');
        await invalidateConfiguration();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to add branch.'),
    }),
    removeBranch: useMutation({
      mutationFn: removeEventEligibleBranch,
      onSuccess: async () => {
        message.success('Eligible branch removed.');
        await invalidateConfiguration();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to remove branch.'),
    }),
    addAssignment: useMutation({
      mutationFn: ({ userId, assignedBy }: { userId: string; assignedBy: string }) =>
        addEventUserAssignment({ eventId: eventId!, userId, assignedBy }),
      onSuccess: async () => {
        message.success('User assigned to event.');
        await invalidateConfiguration();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to assign user.'),
    }),
    removeAssignment: useMutation({
      mutationFn: removeEventUserAssignment,
      onSuccess: async () => {
        message.success('Event assignment removed.');
        await invalidateConfiguration();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to remove assignment.'),
    }),
  };
}

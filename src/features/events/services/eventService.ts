import { supabase } from '../../../lib/supabase';
import type { EventFilters, EventListResult, EventUserAssignment } from '../../../types/event';
import type { EventFormValues } from '../validation/eventSchemas';

function eventPayload(values: EventFormValues) {
  return {
    event_code: values.event_code,
    title: values.title,
    description: values.description || null,
    event_type: values.event_type,
    venue: values.venue,
    event_date: values.event_date.format('YYYY-MM-DD'),
    starts_at: values.starts_at.toISOString(),
    ends_at: values.ends_at.toISOString(),
    attendance_opens_at: values.attendance_opens_at?.toISOString() ?? null,
    attendance_closes_at: values.attendance_closes_at?.toISOString() ?? null,
    voting_opens_at: values.voting_opens_at?.toISOString() ?? null,
    voting_closes_at: values.voting_closes_at?.toISOString() ?? null,
    status: values.status,
    presence_rule: values.presence_rule,
  };
}

export async function listEvents(filters: EventFilters): Promise<EventListResult> {
  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 10;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase.from('events').select('*', { count: 'exact' });

  if (filters.search?.trim()) {
    const search = filters.search.trim().replaceAll('%', '\\%').replaceAll('_', '\\_');
    query = query.or(`title.ilike.%${search}%,event_code.ilike.%${search}%,venue.ilike.%${search}%`);
  }

  if (filters.status && filters.status !== 'all') {
    query = query.eq('status', filters.status);
  }

  const { data, error, count } = await query.order('event_date', { ascending: false }).range(from, to);

  if (error) {
    throw new Error(error.message);
  }

  return { data: data ?? [], count: count ?? 0 };
}

export async function getEvent(id: string) {
  const { data, error } = await supabase.from('events').select('*').eq('id', id).single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function createEvent(values: EventFormValues, userId: string) {
  const { data, error } = await supabase
    .from('events')
    .insert({ ...eventPayload(values), created_by: userId })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function updateEvent(id: string, values: EventFormValues) {
  const { data, error } = await supabase.from('events').update(eventPayload(values)).eq('id', id).select('*').single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function duplicateEvent(id: string, userId: string) {
  const event = await getEvent(id);
  const copyCode = `${event.event_code}-COPY-${Date.now().toString().slice(-5)}`;

  const { data, error } = await supabase
    .from('events')
    .insert({
      ...event,
      id: undefined,
      event_code: copyCode,
      title: `${event.title} Copy`,
      status: 'draft',
      created_by: userId,
      archived_at: null,
      created_at: undefined,
      updated_at: undefined,
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function archiveEvent(id: string) {
  const { data, error } = await supabase
    .from('events')
    .update({ status: 'archived', archived_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function listEventEligibleBranches(eventId: string) {
  const { data, error } = await supabase
    .from('event_eligible_branches')
    .select('*')
    .eq('event_id', eventId)
    .order('bu_branch', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return data ?? [];
}

export async function addEventEligibleBranch(eventId: string, branch: string) {
  const { data, error } = await supabase
    .from('event_eligible_branches')
    .insert({ event_id: eventId, bu_branch: branch })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function removeEventEligibleBranch(id: string) {
  const { error } = await supabase.from('event_eligible_branches').delete().eq('id', id);

  if (error) {
    throw new Error(error.message);
  }
}

export async function listEventUserAssignments(eventId: string): Promise<EventUserAssignment[]> {
  const { data, error } = await supabase
    .from('event_user_assignments')
    .select(
      `
        *,
        profiles(full_name, email, role, assigned_branch)
      `,
    )
    .eq('event_id', eventId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as unknown as EventUserAssignment[];
}

export async function addEventUserAssignment(input: { eventId: string; userId: string; assignedBy: string }) {
  const { data, error } = await supabase
    .from('event_user_assignments')
    .insert({ event_id: input.eventId, user_id: input.userId, assigned_by: input.assignedBy })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function removeEventUserAssignment(id: string) {
  const { error } = await supabase.from('event_user_assignments').delete().eq('id', id);

  if (error) {
    throw new Error(error.message);
  }
}

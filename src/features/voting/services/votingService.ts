import { supabase } from '../../../lib/supabase';
import type { Employee } from '../../../types/employee';
import type {
  PublicVotingSession,
  VoteRecord,
  VotingCandidateWithEmployee,
  VotingCategory,
  VotingCategoryResult,
  VotingParticipation,
} from '../../../types/voting';
import type { VotingCategoryFormValues } from '../validation/votingSchemas';

export interface GeneratedVotingPin {
  employee_id: string;
  id_number: string;
  employee_name: string;
  voting_pin: string;
}

function categoryPayload(values: VotingCategoryFormValues) {
  return {
    category_name: values.category_name,
    description: values.description || null,
    category_type: values.category_type,
    min_selections: values.min_selections,
    max_selections: values.max_selections,
    allow_self_voting: values.allow_self_voting,
    results_visible_while_open: values.results_visible_while_open,
    opens_at: values.opens_at.toISOString(),
    closes_at: values.closes_at.toISOString(),
    status: values.status,
    tie_breaking_rule: values.tie_breaking_rule,
  };
}

export async function listVotingCategories(eventId: string): Promise<VotingCategory[]> {
  const { data, error } = await supabase
    .from('voting_categories')
    .select('*')
    .eq('event_id', eventId)
    .order('opens_at', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return data ?? [];
}

export async function createVotingCategory(eventId: string, userId: string, values: VotingCategoryFormValues) {
  const { data, error } = await supabase
    .from('voting_categories')
    .insert({ ...categoryPayload(values), event_id: eventId, created_by: userId })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function updateVotingCategory(categoryId: string, values: VotingCategoryFormValues) {
  const { data, error } = await supabase
    .from('voting_categories')
    .update(categoryPayload(values))
    .eq('id', categoryId)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function cancelVotingCategory(categoryId: string) {
  const { data, error } = await supabase
    .from('voting_categories')
    .update({ status: 'cancelled' })
    .eq('id', categoryId)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function listVotingCandidates(categoryId: string): Promise<VotingCandidateWithEmployee[]> {
  const { data, error } = await supabase
    .from('voting_category_candidates')
    .select(
      `
        *,
        employees(id_number, name, position, bu_branch)
      `,
    )
    .eq('voting_category_id', categoryId)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as unknown as VotingCandidateWithEmployee[];
}

export async function addVotingCandidate(input: {
  categoryId: string;
  employeeId: string;
  userId: string;
  candidateNumber?: string | null;
}) {
  const { data, error } = await supabase
    .from('voting_category_candidates')
    .insert({
      voting_category_id: input.categoryId,
      employee_id: input.employeeId,
      candidate_number: input.candidateNumber || null,
      created_by: input.userId,
    })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function removeVotingCandidate(candidateId: string) {
  const { error } = await supabase.from('voting_category_candidates').delete().eq('id', candidateId);

  if (error) {
    throw new Error(error.message);
  }
}

export async function uploadVotingCandidatePhoto(input: {
  categoryId: string;
  candidateId: string;
  file: File;
}) {
  const extension = input.file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const path = `${input.categoryId}/${input.candidateId}-${Date.now()}.${extension}`;
  const { error: uploadError } = await supabase.storage
    .from('candidate-photos')
    .upload(path, input.file, {
      cacheControl: '3600',
      upsert: true,
      contentType: input.file.type,
    });

  if (uploadError) {
    throw new Error(uploadError.message);
  }

  const { data, error } = await supabase
    .from('voting_category_candidates')
    .update({ photo_path: path })
    .eq('id', input.candidateId)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function searchPresentEmployeesForEvent(eventId: string, search: string): Promise<Employee[]> {
  const { data, error } = await supabase
    .from('attendance_records')
    .select(
      `
        employee_id,
        employees(*)
      `,
    )
    .eq('event_id', eventId)
    .is('voided_at', null)
    .in('attendance_status', ['present', 'late'])
    .limit(200);

  if (error) {
    throw new Error(error.message);
  }

  const term = search.trim().toLowerCase();
  const employees = new Map<string, Employee>();
  ((data ?? []) as unknown as { employee_id: string; employees: Employee | null }[]).forEach((row) => {
    if (!row.employees || employees.has(row.employee_id)) return;
    if (
      term &&
      !row.employees.name.toLowerCase().includes(term) &&
      !row.employees.id_number.toLowerCase().includes(term)
    ) {
      return;
    }
    employees.set(row.employee_id, row.employees);
  });

  return Array.from(employees.values()).slice(0, 30);
}

export async function generateEventVotingPins(eventId: string, oneTime = false): Promise<GeneratedVotingPin[]> {
  const { data, error } = await supabase.rpc('generate_event_voting_pins', {
    p_event_id: eventId,
    p_one_time: oneTime,
  });

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as GeneratedVotingPin[];
}

export async function listVotingResults(eventId: string): Promise<VotingCategoryResult[]> {
  const [categoriesResult, candidatesResult, votesResult, participationResult] = await Promise.all([
    supabase.from('voting_categories').select('*').eq('event_id', eventId).order('category_name', { ascending: true }),
    supabase
      .from('voting_category_candidates')
      .select(
        `
          *,
          employees(id_number, name, position, bu_branch)
        `,
      ),
    supabase.from('votes').select('*').eq('is_valid', true),
    supabase.from('voting_participation').select('*').eq('event_id', eventId),
  ]);

  const error = categoriesResult.error ?? candidatesResult.error ?? votesResult.error ?? participationResult.error;
  if (error) {
    throw new Error(error.message);
  }

  const categories = categoriesResult.data ?? [];
  const categoryIds = new Set(categories.map((category) => category.id));
  const candidates = ((candidatesResult.data ?? []) as unknown as VotingCandidateWithEmployee[]).filter((candidate) =>
    categoryIds.has(candidate.voting_category_id),
  );
  const votes = ((votesResult.data ?? []) as VoteRecord[]).filter((vote) => categoryIds.has(vote.voting_category_id));
  const participation = ((participationResult.data ?? []) as VotingParticipation[]).filter((row) =>
    categoryIds.has(row.voting_category_id),
  );

  return categories.map((category) => {
    const categoryCandidates = candidates.filter((candidate) => candidate.voting_category_id === category.id);
    const categoryVotes = votes.filter((vote) => vote.voting_category_id === category.id);
    const completedVoters = participation.filter((row) => row.voting_category_id === category.id).length;
    const totalVotes = categoryVotes.length;
    const ranked = categoryCandidates
      .map((candidate) => {
        const count = categoryVotes.filter((vote) => vote.candidate_id === candidate.id).length;
        return {
          candidate,
          votes: count,
          percentage: totalVotes === 0 ? 0 : Number(((count / totalVotes) * 100).toFixed(2)),
          rank: 0,
        };
      })
      .sort((a, b) => b.votes - a.votes || (a.candidate.employees?.name ?? '').localeCompare(b.candidate.employees?.name ?? ''))
      .map((row, index) => ({ ...row, rank: index + 1 }));

    return {
      category,
      total_votes: totalVotes,
      completed_voters: completedVoters,
      candidates: ranked,
    };
  });
}

export async function verifyVoterAccess(input: {
  eventCode: string;
  idNumber: string;
  pin: string;
}): Promise<PublicVotingSession> {
  const { data, error } = await supabase.rpc('verify_voter_access', {
    p_event_code: input.eventCode,
    p_id_number: input.idNumber,
    p_pin: input.pin,
  });

  if (error) {
    throw new Error(error.message);
  }

  return data as PublicVotingSession;
}

export async function submitPublicVote(input: {
  eventCode: string;
  idNumber: string;
  pin: string;
  categoryId: string;
  candidateIds: string[];
}) {
  const { data, error } = await supabase.rpc('submit_public_vote', {
    p_event_code: input.eventCode,
    p_id_number: input.idNumber,
    p_pin: input.pin,
    p_voting_category_id: input.categoryId,
    p_candidate_ids: input.candidateIds,
  });

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

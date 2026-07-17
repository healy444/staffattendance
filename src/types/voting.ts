import type { Employee } from './employee';

export type VotingCategoryType = 'single_choice' | 'multiple_choice' | 'nomination' | 'team_choice';
export type VotingCategoryStatus = 'draft' | 'scheduled' | 'open' | 'closed' | 'cancelled';
export type TieBreakingRule = 'declare_multiple_winners' | 'tie_break_vote' | 'runoff_category' | 'manual_decision';

export interface VotingCategory {
  [key: string]: unknown;
  id: string;
  event_id: string;
  category_name: string;
  description: string | null;
  category_type: VotingCategoryType;
  min_selections: number;
  max_selections: number;
  allow_self_voting: boolean;
  results_visible_while_open: boolean;
  opens_at: string;
  closes_at: string;
  status: VotingCategoryStatus;
  tie_breaking_rule: TieBreakingRule;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface VotingCategoryCandidate {
  [key: string]: unknown;
  id: string;
  voting_category_id: string;
  employee_id: string;
  display_name: string | null;
  candidate_number: string | null;
  description: string | null;
  photo_path: string | null;
  sort_order: number;
  is_active: boolean;
  excluded_reason: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface VotingCandidateWithEmployee extends VotingCategoryCandidate {
  employees: Pick<Employee, 'id_number' | 'name' | 'position' | 'bu_branch'> | null;
}

export interface VotingParticipation {
  [key: string]: unknown;
  id: string;
  event_id: string;
  voting_category_id: string;
  employee_id: string;
  voting_token: string;
  completed_at: string;
  created_at: string;
}

export interface VoteRecord {
  [key: string]: unknown;
  id: string;
  voting_category_id: string;
  voting_participation_id: string;
  voting_token: string;
  candidate_id: string;
  is_valid: boolean;
  invalidated_at: string | null;
  invalidated_by: string | null;
  invalidation_reason: string | null;
  created_at: string;
}

export interface VotingResultCandidate {
  candidate: VotingCandidateWithEmployee;
  votes: number;
  percentage: number;
  rank: number;
}

export interface VotingCategoryResult {
  category: VotingCategory;
  total_votes: number;
  completed_voters: number;
  candidates: VotingResultCandidate[];
}

export interface PublicVotingCandidate {
  id: string;
  display_name: string;
  candidate_number: string | null;
  description: string | null;
  photo_path: string | null;
  employee_name: string;
  position: string;
  bu_branch: string;
}

export interface PublicVotingCategory {
  id: string;
  category_name: string;
  description: string | null;
  category_type: VotingCategoryType;
  min_selections: number;
  max_selections: number;
  allow_self_voting: boolean;
  candidates: PublicVotingCandidate[];
}

export interface PublicVotingSession {
  event: {
    id: string;
    event_code: string;
    title: string;
    venue: string;
    voting_closes_at: string | null;
  };
  employee: {
    id: string;
    id_number: string;
    name: string;
    bu_branch: string;
  };
  categories: PublicVotingCategory[];
}

import dayjs, { type Dayjs } from 'dayjs';
import { z } from 'zod';
import type { VotingCategory } from '../../../types/voting';

const requiredText = (field: string) => z.string().trim().min(1, `${field} is required.`);
const dateValue = z.custom<Dayjs>((value) => dayjs.isDayjs(value), 'A valid date and time is required.');

export const votingCategorySchema = z
  .object({
    category_name: requiredText('Category name').max(140, 'Category name is too long.'),
    description: z.string().trim().max(1000, 'Description is too long.').nullable(),
    category_type: z.enum(['single_choice', 'multiple_choice', 'nomination', 'team_choice']),
    min_selections: z.number().int().min(0),
    max_selections: z.number().int().min(1),
    allow_self_voting: z.boolean(),
    results_visible_while_open: z.boolean(),
    opens_at: dateValue,
    closes_at: dateValue,
    status: z.enum(['draft', 'scheduled', 'open', 'closed', 'cancelled']),
    tie_breaking_rule: z.enum(['declare_multiple_winners', 'tie_break_vote', 'runoff_category', 'manual_decision']),
  })
  .superRefine((values, ctx) => {
    if (values.max_selections < values.min_selections) {
      ctx.addIssue({
        code: 'custom',
        path: ['max_selections'],
        message: 'Maximum selections must be greater than or equal to minimum selections.',
      });
    }

    if (!values.closes_at.isAfter(values.opens_at)) {
      ctx.addIssue({
        code: 'custom',
        path: ['closes_at'],
        message: 'Closing time must be later than opening time.',
      });
    }
  });

export type VotingCategoryFormValues = z.infer<typeof votingCategorySchema>;

export const defaultVotingCategoryValues: VotingCategoryFormValues = {
  category_name: '',
  description: null,
  category_type: 'single_choice',
  min_selections: 1,
  max_selections: 1,
  allow_self_voting: false,
  results_visible_while_open: false,
  opens_at: dayjs().hour(8).minute(0).second(0),
  closes_at: dayjs().hour(17).minute(0).second(0),
  status: 'draft',
  tie_breaking_rule: 'declare_multiple_winners',
};

export function votingCategoryToFormValues(category: VotingCategory): VotingCategoryFormValues {
  return {
    category_name: category.category_name,
    description: category.description,
    category_type: category.category_type,
    min_selections: category.min_selections,
    max_selections: category.max_selections,
    allow_self_voting: category.allow_self_voting,
    results_visible_while_open: category.results_visible_while_open,
    opens_at: dayjs(category.opens_at),
    closes_at: dayjs(category.closes_at),
    status: category.status,
    tie_breaking_rule: category.tie_breaking_rule,
  };
}

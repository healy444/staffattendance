import { z } from 'zod';

const requiredText = (field: string) => z.string().trim().min(1, `${field} is required.`);

export const employeeFormSchema = z.object({
  id_number: requiredText('ID Number').max(80, 'ID Number is too long.'),
  name: requiredText('Name').max(180, 'Name is too long.'),
  position: requiredText('Position').max(140, 'Position is too long.'),
  bu_branch: requiredText('BU Branch').max(140, 'BU Branch is too long.'),
  employment_status: requiredText('Employment status').max(80, 'Employment status is too long.'),
  status: z.enum(['active', 'inactive', 'archived']),
});

export type EmployeeFormValues = z.infer<typeof employeeFormSchema>;

export const defaultEmployeeValues: EmployeeFormValues = {
  id_number: '',
  name: '',
  position: '',
  bu_branch: '',
  employment_status: 'regular',
  status: 'active',
};

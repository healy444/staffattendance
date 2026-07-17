import { supabase } from '../../../lib/supabase';
import type {
  Employee,
  EmployeeAttendanceHistory,
  EmployeeFilters,
  EmployeeImportBatch,
  EmployeeImportMode,
  EmployeeListResult,
  EmployeeVotingHistory,
  ParsedEmployeeRow,
} from '../../../types/employee';
import type { EmployeeFormValues } from '../validation/employeeSchemas';

function applyEmployeeFilters(filters: EmployeeFilters) {
  const page = filters.page ?? 1;
  const pageSize = filters.pageSize ?? 10;
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase.from('employees').select('*', { count: 'exact' });

  if (filters.search?.trim()) {
    const search = filters.search.trim().replaceAll('%', '\\%').replaceAll('_', '\\_');
    query = query.or(`name.ilike.%${search}%,id_number.ilike.%${search}%`);
  }

  if (filters.buBranch) {
    query = query.eq('bu_branch', filters.buBranch);
  }

  if (filters.position) {
    query = query.eq('position', filters.position);
  }

  if (filters.status && filters.status !== 'all') {
    query = query.eq('status', filters.status);
  }

  return query.order('name', { ascending: true }).range(from, to);
}

export async function listEmployees(filters: EmployeeFilters): Promise<EmployeeListResult> {
  const { data, error, count } = await applyEmployeeFilters(filters);

  if (error) {
    throw new Error(error.message);
  }

  return {
    data: data ?? [],
    count: count ?? 0,
  };
}

export async function getEmployee(id: string) {
  const { data, error } = await supabase.from('employees').select('*').eq('id', id).single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function listEmployeeOptions() {
  const { data, error } = await supabase
    .from('employees')
    .select('bu_branch, position')
    .order('bu_branch', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  const branches = Array.from(new Set((data ?? []).map((row) => row.bu_branch).filter(Boolean))).sort();
  const positions = Array.from(new Set((data ?? []).map((row) => row.position).filter(Boolean))).sort();

  return { branches, positions };
}

export async function createEmployee(values: EmployeeFormValues) {
  const { data, error } = await supabase.from('employees').insert(values).select('*').single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function updateEmployee(id: string, values: EmployeeFormValues) {
  const { data, error } = await supabase.from('employees').update(values).eq('id', id).select('*').single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function archiveEmployee(id: string, userId: string) {
  const { data, error } = await supabase
    .from('employees')
    .update({ status: 'archived', archived_at: new Date().toISOString(), archived_by: userId })
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function restoreEmployee(id: string) {
  const { data, error } = await supabase
    .from('employees')
    .update({ status: 'active', archived_at: null, archived_by: null })
    .eq('id', id)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return data;
}

export async function getExistingEmployeesByIdNumbers(idNumbers: string[]) {
  if (idNumbers.length === 0) return new Map<string, Employee>();

  const { data, error } = await supabase.from('employees').select('*').in('id_number', idNumbers);

  if (error) {
    throw new Error(error.message);
  }

  return new Map((data ?? []).map((employee) => [employee.id_number, employee]));
}

export async function importEmployees(
  rows: ParsedEmployeeRow[],
  mode: EmployeeImportMode,
  file: File,
  userId: string,
) {
  const validRows = rows.filter((row) => row.errors.length === 0);
  const invalidRows = rows.filter((row) => row.errors.length > 0);
  const existingEmployees = await getExistingEmployeesByIdNumbers(validRows.map((row) => row.idNumber));

  let importedRows = 0;
  let updatedRows = 0;
  let skippedRows = 0;
  let failedRows = 0;

  const { data: batch, error: batchError } = await supabase
    .from('employee_import_batches')
    .insert({
      file_name: file.name,
      file_size_bytes: file.size,
      imported_by: userId,
      total_rows: rows.length,
      invalid_rows: invalidRows.length,
      import_mode: mode,
    })
    .select('*')
    .single();

  if (batchError) {
    throw new Error(batchError.message);
  }

  const batchId = batch.id;

  if (invalidRows.length > 0) {
    const { error } = await supabase.from('employee_import_errors').insert(
      invalidRows.map((row) => ({
        batch_id: batchId,
        row_number: row.rowNumber,
        raw_data: row.raw,
        errors: row.errors,
      })),
    );

    if (error) {
      throw new Error(error.message);
    }
  }

  for (const row of validRows) {
    const existing = existingEmployees.get(row.idNumber);

    if (existing && mode !== 'update_existing') {
      skippedRows += 1;
      continue;
    }

    const payload = {
      id_number: row.idNumber,
      name: row.name,
      position: row.position,
      bu_branch: row.buBranch,
      employment_status: 'regular',
      status: 'active' as const,
      imported_at: new Date().toISOString(),
      import_batch_id: batchId,
    };

    const request = existing
      ? supabase.from('employees').update(payload).eq('id', existing.id)
      : supabase.from('employees').insert(payload);

    const { error } = await request;

    if (error) {
      failedRows += 1;
    } else if (existing) {
      updatedRows += 1;
    } else {
      importedRows += 1;
    }
  }

  const { data: updatedBatch, error: updateError } = await supabase
    .from('employee_import_batches')
    .update({
      imported_rows: importedRows,
      updated_rows: updatedRows,
      skipped_rows: skippedRows,
      failed_rows: failedRows,
    })
    .eq('id', batchId)
    .select('*')
    .single();

  if (updateError) {
    throw new Error(updateError.message);
  }

  return updatedBatch as EmployeeImportBatch;
}

export async function listImportBatches() {
  const { data, error } = await supabase
    .from('employee_import_batches')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(10);

  if (error) {
    throw new Error(error.message);
  }

  return data ?? [];
}

export async function listEmployeeAttendanceHistory(employeeId: string): Promise<EmployeeAttendanceHistory[]> {
  const { data, error } = await supabase
    .from('attendance_records')
    .select(
      `
        id,
        event_id,
        attendance_session_id,
        employee_id,
        attendance_status,
        logged_at,
        remarks,
        voided_at,
        events(title, event_date, venue),
        attendance_sessions(session_name)
      `,
    )
    .eq('employee_id', employeeId)
    .order('logged_at', { ascending: false })
    .limit(50);

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as unknown as EmployeeAttendanceHistory[];
}

export async function listEmployeeVotingHistory(employeeId: string): Promise<EmployeeVotingHistory[]> {
  const { data, error } = await supabase
    .from('voting_participation')
    .select(
      `
        id,
        event_id,
        voting_category_id,
        employee_id,
        completed_at,
        events(title, event_date),
        voting_categories(category_name)
      `,
    )
    .eq('employee_id', employeeId)
    .order('completed_at', { ascending: false })
    .limit(50);

  if (error) {
    throw new Error(error.message);
  }

  return (data ?? []) as unknown as EmployeeVotingHistory[];
}

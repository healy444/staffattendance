import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { message } from 'antd';
import { queryKeys } from '../../../lib/queryKeys';
import type { EmployeeFilters } from '../../../types/employee';
import { bestEffortAudit } from '../../audit/services/auditService';
import type { EmployeeFormValues } from '../validation/employeeSchemas';
import {
  archiveEmployee,
  createEmployee,
  getEmployee,
  listEmployeeAttendanceHistory,
  listEmployeeOptions,
  listEmployeeVotingHistory,
  listEmployees,
  restoreEmployee,
  updateEmployee,
} from '../services/employeeService';

export function useEmployees(filters: EmployeeFilters) {
  return useQuery({
    queryKey: queryKeys.employees.list(filters),
    queryFn: () => listEmployees(filters),
  });
}

export function useEmployeeOptions() {
  return useQuery({
    queryKey: queryKeys.employees.options(),
    queryFn: listEmployeeOptions,
  });
}

export function useEmployeeDetail(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.employees.detail(id ?? ''),
    queryFn: () => getEmployee(id!),
    enabled: Boolean(id),
  });
}

export function useEmployeeAttendanceHistory(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.employees.attendanceHistory(id ?? ''),
    queryFn: () => listEmployeeAttendanceHistory(id!),
    enabled: Boolean(id),
  });
}

export function useEmployeeVotingHistory(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.employees.votingHistory(id ?? ''),
    queryFn: () => listEmployeeVotingHistory(id!),
    enabled: Boolean(id),
  });
}

export function useEmployeeMutations() {
  const queryClient = useQueryClient();

  const invalidateEmployees = async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.employees.all });
  };

  return {
    create: useMutation({
      mutationFn: createEmployee,
      onSuccess: async (employee) => {
        message.success('Employee created.');
        void bestEffortAudit({
          action: 'employee_update',
          entityType: 'employee',
          entityId: employee.id,
          reason: 'Employee created.',
          newValues: { id_number: employee.id_number, name: employee.name, status: employee.status },
        });
        await invalidateEmployees();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to create employee.'),
    }),
    update: useMutation({
      mutationFn: ({ id, values }: { id: string; values: EmployeeFormValues }) => updateEmployee(id, values),
      onSuccess: async (employee, variables) => {
        message.success('Employee updated.');
        void bestEffortAudit({
          action: 'employee_update',
          entityType: 'employee',
          entityId: variables.id,
          reason: 'Employee updated.',
          newValues: { id_number: employee.id_number, name: employee.name, status: employee.status },
        });
        await invalidateEmployees();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to update employee.'),
    }),
    archive: useMutation({
      mutationFn: ({ id, userId }: { id: string; userId: string }) => archiveEmployee(id, userId),
      onSuccess: async (employee) => {
        message.success('Employee archived.');
        void bestEffortAudit({
          action: 'employee_update',
          entityType: 'employee',
          entityId: employee.id,
          reason: 'Employee archived.',
          newValues: { id_number: employee.id_number, name: employee.name, status: employee.status },
        });
        await invalidateEmployees();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to archive employee.'),
    }),
    restore: useMutation({
      mutationFn: restoreEmployee,
      onSuccess: async (employee) => {
        message.success('Employee restored.');
        void bestEffortAudit({
          action: 'employee_update',
          entityType: 'employee',
          entityId: employee.id,
          reason: 'Employee restored.',
          newValues: { id_number: employee.id_number, name: employee.name, status: employee.status },
        });
        await invalidateEmployees();
      },
      onError: (error) => message.error(error instanceof Error ? error.message : 'Unable to restore employee.'),
    }),
  };
}

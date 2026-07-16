import { Alert, Card, Empty, Typography } from 'antd';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { hasRoleAtLeast } from '../../lib/permissions';
import type { AppRole } from '../../types/auth';

interface ModulePageProps {
  moduleName: string;
  requiredRole?: AppRole;
}

export function ModulePage({ moduleName, requiredRole }: ModulePageProps) {
  const { profile } = useAuth();

  if (requiredRole && !hasRoleAtLeast(profile?.role, requiredRole)) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <section>
      <div className="page-heading">
        <Typography.Title level={2}>{moduleName}</Typography.Title>
      </div>
      <Card>
        <Alert
          type="info"
          showIcon
          message={`${moduleName} is scheduled for the next implementation phase.`}
          description="The foundation is wired with protected routing, role checks, Supabase auth, and the database schema this module will use."
        />
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Module implementation pending" />
      </Card>
    </section>
  );
}

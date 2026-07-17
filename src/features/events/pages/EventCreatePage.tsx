import { Alert, Card, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../auth/AuthContext';
import { EventForm } from '../components/EventForm';
import { useEventMutations } from '../hooks/useEvents';
import type { EventFormValues } from '../validation/eventSchemas';

export function EventCreatePage() {
  const { profile, user } = useAuth();
  const navigate = useNavigate();
  const mutations = useEventMutations();

  const submit = (values: EventFormValues) => {
    if (!user?.id) return;
    mutations.create.mutate(
      { values, userId: user.id },
      {
        onSuccess: (event) => navigate(`/events/${event.id}`),
      },
    );
  };

  return (
    <section>
      <div className="page-heading">
        <Typography.Title level={2}>Create Event</Typography.Title>
      </div>
      <Card>
        {profile?.role === 'attendance_encoder' ? (
          <Alert
            className="form-alert"
            type="warning"
            showIcon
            message="Your current role cannot create events."
            description="Use an Admin or Super Admin account to create and manage events."
          />
        ) : null}
        <EventForm
          submitting={mutations.create.isPending}
          submitLabel="Create Event"
          onCancel={() => navigate('/events')}
          onSubmit={submit}
        />
      </Card>
    </section>
  );
}

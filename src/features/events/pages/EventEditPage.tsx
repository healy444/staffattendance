import { Card, Empty, Typography } from 'antd';
import { useNavigate, useParams } from 'react-router-dom';
import { EventForm } from '../components/EventForm';
import { useEventDetail, useEventMutations } from '../hooks/useEvents';
import { eventToFormValues, type EventFormValues } from '../validation/eventSchemas';

export function EventEditPage() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const eventQuery = useEventDetail(eventId);
  const mutations = useEventMutations();

  const submit = (values: EventFormValues) => {
    if (!eventId) return;
    mutations.update.mutate(
      { id: eventId, values },
      {
        onSuccess: () => navigate(`/events/${eventId}`),
      },
    );
  };

  if (eventQuery.isLoading) {
    return <Card loading />;
  }

  if (!eventQuery.data) {
    return (
      <Card>
        <Empty description="Event not found" />
      </Card>
    );
  }

  return (
    <section>
      <div className="page-heading">
        <Typography.Title level={2}>Edit Event</Typography.Title>
      </div>
      <Card>
        <EventForm
          initialValues={eventToFormValues(eventQuery.data)}
          submitting={mutations.update.isPending}
          submitLabel="Save Changes"
          onCancel={() => navigate(`/events/${eventId}`)}
          onSubmit={submit}
        />
      </Card>
    </section>
  );
}

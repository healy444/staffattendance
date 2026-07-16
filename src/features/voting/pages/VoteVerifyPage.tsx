import { Card, Form, Input, Button, Typography, Alert } from 'antd';
import { useParams } from 'react-router-dom';

export function VoteVerifyPage() {
  const { eventCode } = useParams();

  return (
    <main className="vote-shell">
      <Card className="vote-card">
        <Typography.Title level={1}>Event Voting</Typography.Title>
        <Typography.Text type="secondary">Event code: {eventCode}</Typography.Text>
        <Alert
          type="info"
          showIcon
          className="form-alert"
          message="Secure voter verification will be enabled with the voting module."
        />
        <Form layout="vertical" requiredMark={false}>
          <Form.Item label="Employee ID Number">
            <Input autoComplete="off" />
          </Form.Item>
          <Form.Item label="Voting PIN">
            <Input.Password autoComplete="one-time-code" />
          </Form.Item>
          <Button type="primary" block disabled>
            Verify voter
          </Button>
        </Form>
      </Card>
    </main>
  );
}

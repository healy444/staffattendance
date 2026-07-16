import { MailOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Form, Input, Typography } from 'antd';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../../lib/supabase';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    setMessage(null);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setSubmitting(false);

    if (resetError) {
      setError(resetError.message);
      return;
    }

    setMessage('Password reset instructions have been sent if the account exists.');
  };

  return (
    <main className="auth-shell">
      <Card className="auth-card">
        <Typography.Title level={1}>Reset Password</Typography.Title>
        <Typography.Paragraph type="secondary">Enter your account email to receive reset instructions.</Typography.Paragraph>
        {message ? <Alert type="success" showIcon message={message} className="form-alert" /> : null}
        {error ? <Alert type="error" showIcon message={error} className="form-alert" /> : null}
        <Form layout="vertical" onFinish={submit} requiredMark={false}>
          <Form.Item label="Email" required>
            <Input
              prefix={<MailOutlined />}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="email"
            />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={submitting} block>
            Send reset link
          </Button>
        </Form>
        <div className="auth-footer">
          <Link to="/login">Back to sign in</Link>
        </div>
      </Card>
    </main>
  );
}

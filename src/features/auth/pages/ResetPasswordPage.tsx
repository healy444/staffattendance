import { Alert, Button, Card, Form, Input, Typography } from 'antd';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../../lib/supabase';
import { useAuth } from '../AuthContext';

export function ResetPasswordPage() {
  const { profile, refreshProfile } = useAuth();
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async () => {
    setSubmitting(true);
    setError(null);
    setMessage(null);
    const { error: updateError } = await supabase.auth.updateUser({ password });

    if (!updateError && profile?.must_change_password) {
      const { error: profileError } = await supabase
        .from('profiles')
        .update({ must_change_password: false })
        .eq('id', profile.id);

      if (profileError) {
        setSubmitting(false);
        setError(profileError.message);
        return;
      }

      await refreshProfile();
    }

    setSubmitting(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }

    setMessage('Your password has been updated.');
  };

  return (
    <main className="auth-shell">
      <Card className="auth-card">
        <Typography.Title level={1}>Set New Password</Typography.Title>
        {message ? <Alert type="success" showIcon message={message} className="form-alert" /> : null}
        {error ? <Alert type="error" showIcon message={error} className="form-alert" /> : null}
        <Form layout="vertical" onFinish={submit} requiredMark={false}>
          <Form.Item label="New password" required>
            <Input.Password
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
            />
          </Form.Item>
          <Button type="primary" htmlType="submit" loading={submitting} block>
            Update password
          </Button>
        </Form>
        <div className="auth-footer">
          <Link to="/login">Back to sign in</Link>
        </div>
      </Card>
    </main>
  );
}

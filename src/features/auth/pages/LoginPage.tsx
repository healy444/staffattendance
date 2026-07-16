import { LockOutlined, MailOutlined } from '@ant-design/icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Card, Form, Input, Typography } from 'antd';
import { Controller, useForm } from 'react-hook-form';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { z } from 'zod';
import { useAuth } from '../AuthContext';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

type LoginValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { signIn, session } = useAuth();
  const location = useLocation();
  const from = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? '/dashboard';
  const {
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  if (session) {
    return <Navigate to={from} replace />;
  }

  const onSubmit = async (values: LoginValues) => {
    try {
      await signIn(values.email, values.password);
    } catch (error) {
      setError('root', {
        message: error instanceof Error ? error.message : 'Unable to sign in.',
      });
    }
  };

  return (
    <main className="auth-shell">
      <Card className="auth-card">
        <Typography.Title level={1}>BMPC Attendance</Typography.Title>
        <Typography.Paragraph type="secondary">
          Employee attendance and event voting administration
        </Typography.Paragraph>

        {errors.root?.message ? (
          <Alert type="error" showIcon message={errors.root.message} className="form-alert" />
        ) : null}

        <Form layout="vertical" onFinish={handleSubmit(onSubmit)} requiredMark={false}>
          <Form.Item
            label="Email"
            validateStatus={errors.email ? 'error' : undefined}
            help={errors.email?.message}
          >
            <Controller
              control={control}
              name="email"
              render={({ field }) => (
                <Input {...field} prefix={<MailOutlined />} autoComplete="email" inputMode="email" />
              )}
            />
          </Form.Item>

          <Form.Item
            label="Password"
            validateStatus={errors.password ? 'error' : undefined}
            help={errors.password?.message}
          >
            <Controller
              control={control}
              name="password"
              render={({ field }) => (
                <Input.Password {...field} prefix={<LockOutlined />} autoComplete="current-password" />
              )}
            />
          </Form.Item>

          <Button type="primary" htmlType="submit" loading={isSubmitting} block>
            Sign in
          </Button>
        </Form>

        <div className="auth-footer">
          <Link to="/forgot-password">Forgot password?</Link>
        </div>
      </Card>
    </main>
  );
}

import { Alert, Button, Card, Checkbox, Empty, Form, Input, Radio, Space, Typography } from 'antd';
import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { supabase } from '../../../lib/supabase';
import type { PublicVotingCategory, PublicVotingSession } from '../../../types/voting';
import { usePublicVotingMutations } from '../hooks/useVoting';

export function VoteVerifyPage() {
  const { eventCode } = useParams();
  const mutations = usePublicVotingMutations();
  const [idNumber, setIdNumber] = useState('');
  const [pin, setPin] = useState('');
  const [session, setSession] = useState<PublicVotingSession | null>(null);
  const [selections, setSelections] = useState<Record<string, string[]>>({});

  const verify = () => {
    if (!eventCode) return;
    mutations.verify.mutate(
      { eventCode, idNumber, pin },
      {
        onSuccess: (data) => {
          setSession(data);
          setSelections({});
        },
      },
    );
  };

  const refreshSession = () => {
    if (!eventCode) return;
    mutations.verify.mutate(
      { eventCode, idNumber, pin },
      {
        onSuccess: (data) => {
          setSession(data);
          setSelections({});
        },
      },
    );
  };

  const submitCategory = (category: PublicVotingCategory) => {
    if (!eventCode) return;
    mutations.submit.mutate(
      {
        eventCode,
        idNumber,
        pin,
        categoryId: category.id,
        candidateIds: selections[category.id] ?? [],
      },
      {
        onSuccess: refreshSession,
      },
    );
  };

  const remainingCategories = useMemo(() => session?.categories ?? [], [session]);

  const candidatePhotoUrl = (path: string | null) => {
    if (!path) return null;
    return supabase.storage.from('candidate-photos').getPublicUrl(path).data.publicUrl;
  };

  return (
    <main className="vote-shell">
      <Card className="vote-card voting-flow-card">
        <Typography.Title level={1}>{session?.event.title ?? 'Event Voting'}</Typography.Title>
        <Typography.Text type="secondary">Event code: {eventCode}</Typography.Text>

        {!session ? (
          <>
            <Alert
              type="info"
              showIcon
              className="form-alert"
              message="Enter your employee ID number and event voting PIN."
            />
            <Form layout="vertical" requiredMark={false} onFinish={verify}>
              <Form.Item label="Employee ID Number" required>
                <Input autoComplete="off" value={idNumber} onChange={(event) => setIdNumber(event.target.value)} />
              </Form.Item>
              <Form.Item label="Voting PIN" required>
                <Input.Password autoComplete="one-time-code" value={pin} onChange={(event) => setPin(event.target.value)} />
              </Form.Item>
              <Button type="primary" block htmlType="submit" loading={mutations.verify.isPending} disabled={!idNumber.trim() || !pin.trim()}>
                Verify voter
              </Button>
            </Form>
          </>
        ) : (
          <Space direction="vertical" size="middle" className="full-width">
            <Alert
              type="success"
              showIcon
              message={`Verified: ${session.employee.name}`}
              description={`${session.employee.id_number} - ${session.employee.bu_branch}`}
            />

            {remainingCategories.length === 0 ? (
              <Empty description="No open voting categories remain for this voter" />
            ) : null}

            {remainingCategories.map((category) => {
              const selected = selections[category.id] ?? [];
              const canSubmit = selected.length >= category.min_selections && selected.length <= category.max_selections;

              return (
                <Card key={category.id} size="small" title={category.category_name}>
                  {category.description ? <Typography.Paragraph type="secondary">{category.description}</Typography.Paragraph> : null}
                  <Typography.Text type="secondary">
                    Select {category.min_selections === category.max_selections ? category.max_selections : `${category.min_selections}-${category.max_selections}`}
                  </Typography.Text>

                  <div className="public-candidate-list">
                    {category.max_selections === 1 ? (
                      <Radio.Group
                        className="full-width"
                        value={selected[0]}
                        onChange={(event) => setSelections((current) => ({ ...current, [category.id]: [event.target.value] }))}
                      >
                        <Space direction="vertical" className="full-width">
                          {category.candidates.map((candidate) => (
                            <Radio key={candidate.id} value={candidate.id}>
                              <span className="public-candidate-option">
                                {candidatePhotoUrl(candidate.photo_path) ? (
                                  <img src={candidatePhotoUrl(candidate.photo_path) ?? ''} alt="" />
                                ) : null}
                                <span>
                                  <strong>{candidate.display_name || candidate.employee_name}</strong>
                                  <small>{candidate.bu_branch}</small>
                                </span>
                              </span>
                            </Radio>
                          ))}
                        </Space>
                      </Radio.Group>
                    ) : (
                      <Checkbox.Group
                        className="full-width"
                        value={selected}
                        onChange={(values) =>
                          setSelections((current) => ({ ...current, [category.id]: values.map(String).slice(0, category.max_selections) }))
                        }
                      >
                        <Space direction="vertical" className="full-width">
                          {category.candidates.map((candidate) => (
                            <Checkbox key={candidate.id} value={candidate.id}>
                              <span className="public-candidate-option">
                                {candidatePhotoUrl(candidate.photo_path) ? (
                                  <img src={candidatePhotoUrl(candidate.photo_path) ?? ''} alt="" />
                                ) : null}
                                <span>
                                  <strong>{candidate.display_name || candidate.employee_name}</strong>
                                  <small>{candidate.bu_branch}</small>
                                </span>
                              </span>
                            </Checkbox>
                          ))}
                        </Space>
                      </Checkbox.Group>
                    )}
                  </div>

                  <Button
                    type="primary"
                    block
                    loading={mutations.submit.isPending}
                    disabled={!canSubmit}
                    onClick={() => submitCategory(category)}
                  >
                    Submit Vote
                  </Button>
                </Card>
              );
            })}
          </Space>
        )}
      </Card>
    </main>
  );
}

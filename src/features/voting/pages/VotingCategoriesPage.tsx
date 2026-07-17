import { ArrowLeftOutlined, PlusOutlined, ReloadOutlined, UploadOutlined } from '@ant-design/icons';
import {
  Button,
  Card,
  Checkbox,
  Empty,
  Input,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Typography,
  Upload,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { formatManilaDateTime } from '../../../lib/dateTime';
import type { VotingCandidateWithEmployee, VotingCategory } from '../../../types/voting';
import { bestEffortAudit } from '../../audit/services/auditService';
import { useAuth } from '../../auth/AuthContext';
import { useEventDetail } from '../../events/hooks/useEvents';
import { VotingCategoryDrawer } from '../components/VotingCategoryDrawer';
import { VotingCategoryStatusTag } from '../components/VotingCategoryStatusTag';
import {
  usePresentEmployeeSearch,
  useVotingCandidateMutations,
  useVotingCandidates,
  useVotingCategories,
  useVotingCategoryMutations,
} from '../hooks/useVoting';
import type { GeneratedVotingPin } from '../services/votingService';
import type { VotingCategoryFormValues } from '../validation/votingSchemas';

export function VotingCategoriesPage() {
  const { eventId } = useParams();
  const { user } = useAuth();
  const eventQuery = useEventDetail(eventId);
  const categoriesQuery = useVotingCategories(eventId);
  const categoryMutations = useVotingCategoryMutations(eventId);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<VotingCategory | null>(null);
  const [candidateCategory, setCandidateCategory] = useState<VotingCategory | null>(null);
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | undefined>();
  const [candidateNumber, setCandidateNumber] = useState('');
  const [oneTimePins, setOneTimePins] = useState(false);
  const [generatedPins, setGeneratedPins] = useState<GeneratedVotingPin[]>([]);
  const candidateQuery = useVotingCandidates(candidateCategory?.id);
  const employeeQuery = usePresentEmployeeSearch(eventId, employeeSearch);
  const candidateMutations = useVotingCandidateMutations(eventId, candidateCategory?.id);

  useEffect(() => {
    if (!candidateCategory && (categoriesQuery.data ?? []).length > 0) {
      setCandidateCategory(categoriesQuery.data?.[0] ?? null);
    }
  }, [candidateCategory, categoriesQuery.data]);

  const openCreate = () => {
    setSelectedCategory(null);
    setDrawerOpen(true);
  };

  const openEdit = (category: VotingCategory) => {
    setSelectedCategory(category);
    setDrawerOpen(true);
  };

  const closeDrawer = () => {
    setDrawerOpen(false);
    setSelectedCategory(null);
  };

  const submitCategory = (values: VotingCategoryFormValues) => {
    if (selectedCategory) {
      categoryMutations.update.mutate(
        { categoryId: selectedCategory.id, values },
        {
          onSuccess: closeDrawer,
        },
      );
      return;
    }

    if (!user?.id) return;
    categoryMutations.create.mutate(
      { userId: user.id, values },
      {
        onSuccess: closeDrawer,
      },
    );
  };

  const addCandidate = () => {
    if (!selectedEmployeeId || !user?.id) return;
    const employeeId = selectedEmployeeId;
    candidateMutations.add.mutate(
      { employeeId, userId: user.id, candidateNumber: candidateNumber || null },
      {
        onSuccess: () => {
          void bestEffortAudit({
            action: 'candidate_added',
            entityType: 'voting_category',
            entityId: candidateCategory?.id ?? null,
            reason: 'Candidate added to voting category.',
            newValues: {
              event_id: eventId,
              voting_category_id: candidateCategory?.id,
              employee_id: employeeId,
            },
          });
          setSelectedEmployeeId(undefined);
          setCandidateNumber('');
        },
      },
    );
  };

  const removeCandidate = (candidate: VotingCandidateWithEmployee) => {
    candidateMutations.remove.mutate(candidate.id, {
      onSuccess: () => {
        void bestEffortAudit({
          action: 'candidate_removed',
          entityType: 'voting_category',
          entityId: candidateCategory?.id ?? null,
          reason: 'Candidate removed from voting category.',
          oldValues: {
            event_id: eventId,
            voting_category_id: candidateCategory?.id,
            candidate_id: candidate.id,
            employee_id: candidate.employee_id,
          },
        });
      },
    });
  };

  const uploadCandidatePhoto = (candidate: VotingCandidateWithEmployee, file: File) => {
    candidateMutations.uploadPhoto.mutate(
      { candidateId: candidate.id, file },
      {
        onSuccess: () => {
          void bestEffortAudit({
            action: 'candidate_photo_upload',
            entityType: 'voting_category',
            entityId: candidateCategory?.id ?? null,
            reason: 'Candidate photo uploaded.',
            newValues: {
              event_id: eventId,
              voting_category_id: candidateCategory?.id,
              candidate_id: candidate.id,
              employee_id: candidate.employee_id,
              file_name: file.name,
              file_type: file.type,
              file_size: file.size,
            },
          });
        },
      },
    );
  };

  const generatePins = () => {
    categoryMutations.generatePins.mutate(
      { oneTime: oneTimePins },
      {
        onSuccess: (pins) => {
          setGeneratedPins(pins);
          void bestEffortAudit({
            action: 'voting_pin_generation',
            entityType: 'voter_credentials',
            entityId: eventId ?? null,
            reason: 'Voting PINs generated for present event employees.',
            newValues: {
              event_id: eventId,
              event_code: eventQuery.data?.event_code,
              generated_count: pins.length,
              one_time: oneTimePins,
            },
          });
        },
      },
    );
  };

  const employeeOptions = useMemo(
    () =>
      (employeeQuery.data ?? []).map((employee) => ({
        value: employee.id,
        label: `${employee.name} (${employee.id_number})`,
      })),
    [employeeQuery.data],
  );

  const categoryColumns: ColumnsType<VotingCategory> = [
    {
      title: 'Category',
      dataIndex: 'category_name',
      key: 'category_name',
      render: (name: string, category) => (
        <Button type="link" className="table-link-button" onClick={() => setCandidateCategory(category)}>
          {name}
        </Button>
      ),
    },
    {
      title: 'Type',
      dataIndex: 'category_type',
      key: 'category_type',
      responsive: ['md'],
      render: (value: string) => value.replaceAll('_', ' '),
    },
    {
      title: 'Selections',
      key: 'selections',
      render: (_, category) => `${category.min_selections}-${category.max_selections}`,
    },
    {
      title: 'Window',
      key: 'window',
      responsive: ['lg'],
      render: (_, category) => `${formatManilaDateTime(category.opens_at)} to ${formatManilaDateTime(category.closes_at)}`,
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: VotingCategory['status']) => <VotingCategoryStatusTag status={status} />,
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 170,
      render: (_, category) => (
        <Space>
          <Button size="small" onClick={() => openEdit(category)}>
            Edit
          </Button>
          {category.status !== 'cancelled' ? (
            <Popconfirm
              title="Cancel voting category?"
              okText="Cancel category"
              onConfirm={() => categoryMutations.cancel.mutate(category.id)}
            >
              <Button size="small" danger>
                Cancel
              </Button>
            </Popconfirm>
          ) : null}
        </Space>
      ),
    },
  ];

  const candidateColumns: ColumnsType<VotingCandidateWithEmployee> = [
    {
      title: 'Candidate',
      key: 'candidate',
      render: (_, candidate) => (
        <div>
          <Typography.Text strong>{candidate.display_name || candidate.employees?.name || 'Unnamed candidate'}</Typography.Text>
          <br />
          <Typography.Text type="secondary">{candidate.employees?.id_number}</Typography.Text>
        </div>
      ),
    },
    {
      title: 'Branch',
      key: 'branch',
      responsive: ['md'],
      render: (_, candidate) => candidate.employees?.bu_branch,
    },
    {
      title: 'Candidate No.',
      dataIndex: 'candidate_number',
      key: 'candidate_number',
      responsive: ['lg'],
      render: (value: string | null) => value || '-',
    },
    {
      title: 'Photo',
      key: 'photo',
      responsive: ['lg'],
      render: (_, candidate) => (
        <Space>
          {candidate.photo_path ? <Typography.Text type="secondary">Uploaded</Typography.Text> : <Typography.Text type="secondary">None</Typography.Text>}
          <Upload
            accept="image/png,image/jpeg,image/webp"
            maxCount={1}
            showUploadList={false}
            beforeUpload={(file) => {
              uploadCandidatePhoto(candidate, file);
              return false;
            }}
          >
            <Button size="small" icon={<UploadOutlined />} loading={candidateMutations.uploadPhoto.isPending}>
              Upload
            </Button>
          </Upload>
        </Space>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: 100,
      render: (_, candidate) => (
        <Popconfirm title="Remove candidate?" onConfirm={() => removeCandidate(candidate)}>
          <Button size="small" danger>
            Remove
          </Button>
        </Popconfirm>
      ),
    },
  ];

  return (
    <section>
      <div className="page-heading">
        <div>
          <Typography.Title level={2}>Voting Categories</Typography.Title>
          <Typography.Text type="secondary">{eventQuery.data?.title ?? 'Event voting setup'}</Typography.Text>
        </div>
        <Space wrap>
          <Button icon={<ArrowLeftOutlined />}>
            <Link to={`/events/${eventId}`}>Back to Event</Link>
          </Button>
          <Button icon={<ReloadOutlined />} onClick={() => void categoriesQuery.refetch()}>
            Refresh
          </Button>
          <Popconfirm
            title="Generate voting PINs for present employees?"
            description={<Checkbox checked={oneTimePins} onChange={(event) => setOneTimePins(event.target.checked)}>One-time PINs</Checkbox>}
            okText="Generate"
            onConfirm={generatePins}
          >
            <Button loading={categoryMutations.generatePins.isPending}>Generate PINs</Button>
          </Popconfirm>
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            Add Category
          </Button>
        </Space>
      </div>

      <Card>
        <Table
          rowKey="id"
          columns={categoryColumns}
          dataSource={categoriesQuery.data ?? []}
          loading={categoriesQuery.isLoading || categoriesQuery.isFetching}
          locale={{ emptyText: <Empty description="No voting categories configured" /> }}
          pagination={false}
          scroll={{ x: 980 }}
        />
      </Card>

      <Card className="content-panel" title={candidateCategory ? `Candidates: ${candidateCategory.category_name}` : 'Candidates'}>
        {candidateCategory ? (
          <>
            <div className="candidate-toolbar">
              <Select
                showSearch
                allowClear
                placeholder="Search present employees"
                value={selectedEmployeeId}
                options={employeeOptions}
                loading={employeeQuery.isLoading}
                filterOption={false}
                onSearch={setEmployeeSearch}
                onChange={setSelectedEmployeeId}
              />
              <Input
                placeholder="Candidate no."
                value={candidateNumber}
                onChange={(event) => setCandidateNumber(event.target.value)}
              />
              <Button type="primary" loading={candidateMutations.add.isPending} disabled={!selectedEmployeeId} onClick={addCandidate}>
                Add Candidate
              </Button>
            </div>
            <Table
              rowKey="id"
              columns={candidateColumns}
              dataSource={candidateQuery.data ?? []}
              loading={candidateQuery.isLoading || candidateQuery.isFetching}
              pagination={false}
              scroll={{ x: 760 }}
            />
          </>
        ) : (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Select a category to manage candidates" />
        )}
      </Card>

      <VotingCategoryDrawer
        open={drawerOpen}
        category={selectedCategory}
        submitting={categoryMutations.create.isPending || categoryMutations.update.isPending}
        onClose={closeDrawer}
        onSubmit={submitCategory}
      />

      <Modal
        title="Generated Voting PINs"
        open={generatedPins.length > 0}
        onCancel={() => setGeneratedPins([])}
        footer={<Button onClick={() => setGeneratedPins([])}>Close</Button>}
        width={760}
      >
        <Table
          rowKey="employee_id"
          dataSource={generatedPins}
          pagination={{ pageSize: 8 }}
          columns={[
            { title: 'ID Number', dataIndex: 'id_number', key: 'id_number' },
            { title: 'Employee', dataIndex: 'employee_name', key: 'employee_name' },
            { title: 'Voting PIN', dataIndex: 'voting_pin', key: 'voting_pin' },
          ]}
        />
      </Modal>
    </section>
  );
}

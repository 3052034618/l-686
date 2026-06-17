import { useState, useEffect, useMemo } from 'react'
import {
  Table,
  Button,
  Modal,
  Form,
  Select,
  Tag,
  Space,
  message,
  Card,
  Tabs,
  Descriptions,
  Input,
  Drawer,
  Alert,
  Divider,
  Avatar,
  Tooltip,
  Row,
  Col,
  Badge
} from 'antd'
import {
  CheckOutlined,
  CloseOutlined,
  EyeOutlined,
  ExclamationCircleOutlined,
  UserOutlined,
  ContainerOutlined,
  InfoCircleOutlined
} from '@ant-design/icons'
import { api, useAppStore } from '../store/appStore'
import dayjs from 'dayjs'

const { Option } = Select
const { TabPane } = Tabs
const { TextArea } = Input

function parseAdjustmentNote(note: string | null | undefined) {
  if (!note) return { hasPending: false, pendingData: null as any, plainNote: note || '-' }
  if (note.startsWith('{')) {
    try {
      const parsed = JSON.parse(note)
      if (parsed._pendingData) {
        return {
          hasPending: true,
          pendingData: parsed._pendingData,
          plainNote: parsed._note || ''
        }
      }
    } catch (_) {}
  }
  return { hasPending: false, pendingData: null, plainNote: note }
}

export default function ApprovalCenter() {
  const [approvals, setApprovals] = useState<any[]>([])
  const [activeTab, setActiveTab] = useState('pending')
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [selectedApproval, setSelectedApproval] = useState<any>(null)
  const [relatedData, setRelatedData] = useState<any>(null)
  const [pools, setPools] = useState<any[]>([])
  const [filterType, setFilterType] = useState<string>('all')
  const [rejectForm] = Form.useForm()
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false)
  const currentUser = useAppStore((state) => state.currentUser)

  useEffect(() => {
    fetchData()
    loadPools()
  }, [activeTab])

  const loadPools = async () => {
    try {
      const list = await api.pool.getAll()
      setPools(list)
    } catch (_) {}
  }

  const fetchData = async () => {
    try {
      let data
      if (activeTab === 'pending') {
        data = await api.approval.getPending()
      } else if (activeTab === 'all') {
        data = await api.approval.getAll()
      } else {
        data = await api.approval.getAll({ status: activeTab })
      }
      setApprovals(data)
    } catch (e) {
      message.error('获取数据失败')
    }
  }

  const loadRelatedData = async (approval: any) => {
    try {
      if (approval.type === '投喂计划') {
        const data = await api.feedingPlan.getById(approval.relatedId)
        setRelatedData(data)
      } else if (approval.type === '展池分配') {
        const data = await api.poolAssignment.getById(approval.relatedId)
        setRelatedData(data)
      } else if (approval.type === '调班申请') {
        const requests = await api.schedule.getShiftChangeRequests()
        setRelatedData(requests.find((r: any) => r.id === approval.relatedId))
      }
    } catch (e) {
      console.error('加载关联数据失败:', e)
    }
  }

  const handleViewDetail = async (record: any) => {
    setSelectedApproval(record)
    await loadRelatedData(record)
    setIsDetailOpen(true)
  }

  const handleApprove = async (record: any) => {
    Modal.confirm({
      title: '审批通过确认',
      icon: <CheckOutlined style={{ color: '#52c41a' }} />,
      content: (
        <>
          <p>
            确定通过此 <Tag color="blue">{record.type}</Tag> 审批吗？
          </p>
          {record.type === '展池分配' && (
            <Alert
              type="warning"
              showIcon
              message="通过后将执行以下变更"
              description="动物展池将被调整为新池，原分配记录会同步更新。"
              style={{ marginTop: 8 }}
            />
          )}
          {record.type === '调班申请' && (
            <Alert
              type="warning"
              showIcon
              message="通过后将立即执行排班调整"
              description="申请人（和对班员工）的排班将立即变更。"
              style={{ marginTop: 8 }}
            />
          )}
          <div style={{ marginTop: 12, color: '#666', fontSize: 12 }}>
            审批人：<strong>{currentUser?.name || '-'}</strong>
            {currentUser?.position && `（${currentUser.position}）`}
          </div>
        </>
      ),
      onOk: async () => {
        try {
          await api.approval.approve(record.id, currentUser?.name || '馆长')
          message.success(`审批通过：${record.type} #${record.relatedId}`)
          fetchData()
          if (isDetailOpen && selectedApproval?.id === record.id) {
            await loadRelatedData({ ...record, status: '已批准' })
          }
        } catch (e) {
          message.error('操作失败')
        }
      },
      okText: '确认通过',
      okButtonProps: { type: 'primary' }
    })
  }

  const openRejectModal = (record: any) => {
    rejectForm.resetFields()
    setSelectedApproval(record)
    setIsRejectModalOpen(true)
  }

  const handleRejectConfirm = async () => {
    if (!selectedApproval) return
    try {
      const values = await rejectForm.validateFields()
      await api.approval.reject(selectedApproval.id, currentUser?.name || '馆长', values.comment)
      message.success(`已拒绝：${selectedApproval.type} #${selectedApproval.relatedId}`)
      setIsRejectModalOpen(false)
      rejectForm.resetFields()
      fetchData()
      if (isDetailOpen) {
        const refreshed = [...approvals].map(a => a.id === selectedApproval.id ? { ...a, status: '已拒绝' } : a)
        setApprovals(refreshed)
      }
    } catch (e: any) {
      if (e?.errorFields) return
      message.error('操作失败')
    }
  }

  const pendingCount = useMemo(() => approvals.filter(a => a.status === '待审批').length, [approvals])

  const columns = [
    {
      title: '审批类型',
      dataIndex: 'type',
      width: 120,
      render: (type: string) => {
        const icons: Record<string, any> = {
          '投喂计划': '🍣',
          '展池分配': <ContainerOutlined />,
          '调班申请': <UserOutlined />
        }
        const colors: Record<string, string> = {
          '投喂计划': 'blue',
          '展池分配': 'green',
          '调班申请': 'orange'
        }
        return (
          <Space>
            <span style={{ fontSize: 14 }}>{icons[type] || '📋'}</span>
            <Tag color={colors[type]}>{type}</Tag>
          </Space>
        )
      }
    },
    {
      title: '申请摘要',
      dataIndex: 'summary',
      width: 260,
      render: (_: any, record: any) => {
        const parsed = parseAdjustmentNote(record.adjustmentNote)
        if (record.type === '展池分配' && parsed.hasPending) {
          const pd = parsed.pendingData
          const origPool = relatedData?.pool?.name || pools.find(p => p.id === relatedData?.poolId)?.name || '-'
          const targetPool = pools.find(p => p.id === pd.poolId)?.name || `#${pd.poolId}`
          return (
            <Space direction="vertical" size={0}>
              <span style={{ fontWeight: 500 }}>{pd.summary || '展池调整'}</span>
              <span style={{ fontSize: 12, color: '#888' }}>
                {origPool} <Tag color="orange" style={{ margin: '0 4px' }}>→</Tag> {targetPool}
              </span>
            </Space>
          )
        }
        if (record.type === '调班申请') {
          const detail = relatedData
          if (detail && detail.id === record.relatedId) {
            return (
              <Space direction="vertical" size={0}>
                <span>{detail.applicant?.name || '未知'} 申请调班</span>
                <span style={{ fontSize: 12, color: '#888' }}>
                  {dayjs(detail.originalDate).format('MM-DD')} {detail.originalShift}
                  <Tag style={{ margin: '0 4px' }}>→</Tag>
                  {dayjs(detail.targetDate).format('MM-DD')} {detail.targetShift}
                </span>
              </Space>
            )
          }
        }
        return parsed.plainNote || `${record.type} #${record.relatedId}`
      }
    },
    {
      title: '申请人',
      dataIndex: 'applicant',
      width: 100,
      render: (applicant: string) => (
        <Space>
          <Avatar size={22} icon={<UserOutlined />} />
          <span>{applicant || '-'}</span>
        </Space>
      )
    },
    {
      title: '申请人角色',
      dataIndex: 'applicantRole',
      width: 100,
      render: (r: string) => r || '-'
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 100,
      render: (status: string) => {
        const colors: Record<string, string> = {
          '待审批': 'orange',
          '已批准': 'green',
          '已拒绝': 'red',
          '已调整': 'blue'
        }
        const dotColors: Record<string, string> = {
          '待审批': '#faad14',
          '已批准': '#52c41a',
          '已拒绝': '#ff4d4f',
          '已调整': '#1890ff'
        }
        return (
          <Badge
            status={(status === '待审批' ? 'processing' : status === '已批准' ? 'success' : status === '已拒绝' ? 'error' : 'default') as any}
            color={dotColors[status]}
            text={<Tag color={colors[status]}>{status}</Tag>}
          />
        )
      }
    },
    {
      title: '审批人',
      dataIndex: 'approver',
      width: 100,
      render: (approver: string) => approver ? (
        <Space>
          <Avatar size={22} icon={<UserOutlined />} />
          <span>{approver}</span>
        </Space>
      ) : <span style={{ color: '#bbb' }}>等待处理</span>
    },
    {
      title: '审批时间',
      dataIndex: 'approvalAt',
      width: 150,
      render: (t: string) => t ? dayjs(t).format('YYYY-MM-DD HH:mm') : <span style={{ color: '#bbb' }}>-</span>
    },
    {
      title: '申请时间',
      dataIndex: 'createdAt',
      width: 150,
      render: (t: string) => dayjs(t).format('YYYY-MM-DD HH:mm')
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
      fixed: 'right' as any,
      render: (_: any, record: any) => (
        <Space>
          <Button type="link" icon={<EyeOutlined />} onClick={() => handleViewDetail(record)}>
            详情
          </Button>
          {record.status === '待审批' && (
            <>
              <Button type="link" icon={<CheckOutlined />} onClick={() => handleApprove(record)}>
                通过
              </Button>
              <Button type="link" danger icon={<CloseOutlined />} onClick={() => openRejectModal(record)}>
                拒绝
              </Button>
            </>
          )}
        </Space>
      )
    }
  ]

  const renderPoolAssignmentDetail = () => {
    if (!relatedData) return <Alert type="info" message="未加载到展池分配记录" />
    const parsed = parseAdjustmentNote(selectedApproval.adjustmentNote)
    const origPoolName = relatedData.pool?.name || pools.find(p => p.id === relatedData.poolId)?.name || '-'
    let targetPoolName = origPoolName
    if (parsed.hasPending && parsed.pendingData?.poolId) {
      targetPoolName = pools.find(p => p.id === parsed.pendingData.poolId)?.name || `#${parsed.pendingData.poolId}`
    }
    const isChanged = origPoolName !== targetPoolName
    const isPassed = selectedApproval.status === '已批准'
    const isRejected = selectedApproval.status === '已拒绝'

    return (
      <>
        <Descriptions title="动物基本信息" bordered column={2} size="small">
          <Descriptions.Item label="动物名称">{relatedData.animal?.name || '-'}</Descriptions.Item>
          <Descriptions.Item label="种类">{relatedData.animal?.species || '-'}</Descriptions.Item>
          <Descriptions.Item label="健康状况">
            <Tag color={relatedData.animal?.healthStatus === '健康' ? 'green' : 'orange'}>
              {relatedData.animal?.healthStatus || '-'}
            </Tag>
          </Descriptions.Item>
          <Descriptions.Item label="食性">{relatedData.animal?.dietType || '-'}</Descriptions.Item>
          <Descriptions.Item label="是否孕期">
            {relatedData.animal?.isPregnant
              ? <Tag color="purple">是（需隔离区）</Tag>
              : <span style={{ color: '#999' }}>否</span>}
          </Descriptions.Item>
          <Descriptions.Item label="分配编号">#{relatedData.id}</Descriptions.Item>
        </Descriptions>

        <Divider orientation="left" plain style={{ fontSize: 14 }}>
          <strong>展池调整信息</strong>
        </Divider>

        <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
          <Col xs={24} sm={12}>
            <Card size="small" title={<span><InfoCircleOutlined /> 当前/原展池</span>} style={{ borderLeft: '3px solid #1890ff' }}>
              <Space direction="vertical" style={{ width: '100%' }}>
                <div>
                  <span style={{ color: '#888' }}>展池名称：</span>
                  <strong>{origPoolName}</strong>
                </div>
                <div>
                  <span style={{ color: '#888' }}>类型：</span>
                  {relatedData.pool?.poolType || '-'}
                </div>
                <div>
                  <span style={{ color: '#888' }}>容量：</span>
                  {relatedData.pool?.capacity ? `${relatedData.pool.capacity} 只` : '-'}
                </div>
                <div>
                  <span style={{ color: '#888' }}>状态：</span>
                  <Tag color={relatedData.pool?.status === '正常' ? 'green' : 'default'}>
                    {relatedData.pool?.status || '未知'}
                  </Tag>
                </div>
              </Space>
            </Card>
          </Col>
          <Col xs={24} sm={12}>
            <Card
              size="small"
              title={<span><ContainerOutlined /> 目标展池（申请调整）</span>}
              style={{
                borderLeft: `3px solid ${isChanged ? '#faad14' : '#d9d9d9'}`,
                opacity: parsed.hasPending ? 1 : 0.6
              }}
            >
              {parsed.hasPending ? (
                <Space direction="vertical" style={{ width: '100%' }}>
                  <div>
                    <span style={{ color: '#888' }}>展池名称：</span>
                    <strong style={{ color: isPassed ? '#52c41a' : '#fa8c16' }}>{targetPoolName}</strong>
                    {isChanged && !isPassed && !isRejected && <Badge status="processing" style={{ marginLeft: 8 }} />}
                    {isChanged && isPassed && <Tag color="green" style={{ marginLeft: 8 }}>已生效</Tag>}
                  </div>
                  <div>
                    <span style={{ color: '#888' }}>类型：</span>
                    {pools.find(p => p.id === parsed.pendingData.poolId)?.poolType || '-'}
                  </div>
                  <div>
                    <span style={{ color: '#888' }}>容量：</span>
                    {(() => {
                      const t = pools.find(p => p.id === parsed.pendingData.poolId)
                      return t?.capacity ? `${t.capacity} 只` : '-'
                    })()}
                  </div>
                </Space>
              ) : (
                <Alert
                  type="info"
                  showIcon={false}
                  message="本次申请未附带新的展池调整信息"
                  description="可能是首次分配审批，无需调整展池"
                />
              )}
            </Card>
          </Col>
        </Row>

        <Descriptions title="分配时间段与备注" bordered column={2} size="small">
          <Descriptions.Item label="展示开始">
            {relatedData.startDate ? dayjs(relatedData.startDate).format('YYYY-MM-DD HH:mm') : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="展示结束">
            {relatedData.endDate ? dayjs(relatedData.endDate).format('YYYY-MM-DD HH:mm') : '-'}
          </Descriptions.Item>
          <Descriptions.Item label="当前分配状态" span={2}>
            <Space>
              <Tag color={relatedData.status === '已批准' ? 'green' : relatedData.status === '已拒绝' ? 'red' : 'orange'}>
                {relatedData.status || '待审批'}
              </Tag>
              {relatedData.approvalAt && (
                <span style={{ color: '#888', fontSize: 12 }}>
                  处理时间：{dayjs(relatedData.approvalAt).format('YYYY-MM-DD HH:mm')}
                </span>
              )}
            </Space>
          </Descriptions.Item>
          {parsed.plainNote && (
            <Descriptions.Item label="调整原因/备注" span={2}>
              <span style={{ whiteSpace: 'pre-wrap' }}>{parsed.plainNote || '-'}</span>
            </Descriptions.Item>
          )}
          {parsed.pendingData?.notes && parsed.pendingData.notes !== parsed.plainNote && (
            <Descriptions.Item label="附加说明" span={2}>
              {parsed.pendingData.notes}
            </Descriptions.Item>
          )}
        </Descriptions>

        {(isPassed || isRejected) && (
          <Alert
            style={{ marginTop: 16 }}
            type={isPassed ? 'success' : 'error'}
            showIcon
            message={isPassed ? '审批已通过' : '审批已拒绝'}
            description={isPassed
              ? `审批人：${selectedApproval.approver || '-'}，于 ${dayjs(selectedApproval.approvalAt).format('YYYY-MM-DD HH:mm:ss')} 通过，动物所在展池${isChanged ? '已同步更新' : '未变更'}。`
              : `审批人：${selectedApproval.approver || '-'}，原分配记录保持不变。${selectedApproval.approvalComment ? `拒绝原因：${selectedApproval.approvalComment}` : ''}`
            }
          />
        )}
      </>
    )
  }

  const renderRelatedData = () => {
    if (!relatedData) return <Alert type="info" message="暂无关联数据" />

    if (selectedApproval?.type === '投喂计划') {
      return (
        <Descriptions title="投喂计划详情" bordered column={2} size="small">
          <Descriptions.Item label="动物">{relatedData.animal?.name}</Descriptions.Item>
          <Descriptions.Item label="种类">{relatedData.animal?.species}</Descriptions.Item>
          <Descriptions.Item label="投喂时间">{dayjs(relatedData.feedingTime).format('YYYY-MM-DD HH:mm')}</Descriptions.Item>
          <Descriptions.Item label="食物类型">{relatedData.foodType}</Descriptions.Item>
          <Descriptions.Item label="投喂量">{relatedData.foodAmount} kg</Descriptions.Item>
          <Descriptions.Item label="状态">
            <Tag color={relatedData.status === '待执行' ? 'green' : 'orange'}>{relatedData.status}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="备注" span={2}>{relatedData.notes || '-'}</Descriptions.Item>
        </Descriptions>
      )
    } else if (selectedApproval?.type === '展池分配') {
      return renderPoolAssignmentDetail()
    } else if (selectedApproval?.type === '调班申请') {
      return (
        <>
          <Descriptions title="调班申请详情" bordered column={2} size="small">
            <Descriptions.Item label="申请编号">#{relatedData.id}</Descriptions.Item>
            <Descriptions.Item label="申请人">
              <Space>
                <Avatar size="small" icon={<UserOutlined />} />
                {relatedData.applicant?.name}
                {relatedData.applicant?.position && `（${relatedData.applicant.position}）`}
              </Space>
            </Descriptions.Item>
            <Descriptions.Item label="对班员工">
              {relatedData.targetEmployee?.name || <span style={{ color: '#999' }}>无（单人调班）</span>}
            </Descriptions.Item>
            <Descriptions.Item label="申请状态">
              <Tag color={relatedData.status === '已批准' ? 'green' : relatedData.status === '已拒绝' ? 'red' : 'orange'}>
                {relatedData.status}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="原排班">
              <Space>
                <span>{dayjs(relatedData.originalDate).format('YYYY-MM-DD ddd')}</span>
                <Tag color="blue">{relatedData.originalShift}</Tag>
              </Space>
            </Descriptions.Item>
            <Descriptions.Item label="目标排班">
              <Space>
                <span>{dayjs(relatedData.targetDate).format('YYYY-MM-DD ddd')}</span>
                <Tag color="green">{relatedData.targetShift}</Tag>
              </Space>
            </Descriptions.Item>
            <Descriptions.Item label="调班原因" span={2}>{relatedData.reason || '-'}</Descriptions.Item>
            {relatedData.approver && (
              <Descriptions.Item label="审批人">
                {relatedData.approver?.name || `${relatedData.approverId}`}
              </Descriptions.Item>
            )}
            {relatedData.approvalAt && (
              <Descriptions.Item label="审批时间">
                {dayjs(relatedData.approvalAt).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
            )}
            {relatedData.rejectReason && (
              <Descriptions.Item label="拒绝原因" span={2}>
                <span style={{ color: '#ff4d4f' }}>{relatedData.rejectReason}</span>
              </Descriptions.Item>
            )}
          </Descriptions>
          {(relatedData.status === '已批准' || relatedData.status === '已拒绝') && (
            <Alert
              style={{ marginTop: 16 }}
              type={relatedData.status === '已批准' ? 'success' : 'error'}
              showIcon
              message={relatedData.status === '已批准' ? '调班申请已处理完成' : '调班申请已被拒绝'}
              description={relatedData.status === '已批准'
                ? '申请人排班已更新，若有对班员工则双方已互换。'
                : `原排班保持不变。`
              }
            />
          )}
        </>
      )
    }
    return null
  }

  const filteredApprovals = useMemo(() => {
    if (filterType === 'all') return approvals
    return approvals.filter(a => a.type === filterType)
  }, [approvals, filterType])

  return (
    <div className="page-container">
      <Card>
        <div className="card-header">
          <h2>审批中心</h2>
          <Space>
            <Select value={filterType} onChange={setFilterType} style={{ width: 140 }}>
              <Option value="all">全部类型</Option>
              <Option value="投喂计划">投喂计划</Option>
              <Option value="展池分配">展池分配</Option>
              <Option value="调班申请">调班申请</Option>
            </Select>
          </Space>
        </div>

        <Alert
          message={
            <Space>
              <ExclamationCircleOutlined />
              <span>当前有 <Badge count={pendingCount} showZero color="#faad14" /> 项待审批</span>
              <span style={{ color: '#888', fontSize: 12 }}>
                当前登录：<strong>{currentUser?.name || '-'}</strong>
                {currentUser?.position && `（${currentUser.position}）`}
              </span>
            </Space>
          }
          type={pendingCount > 0 ? 'warning' : 'success'}
          showIcon={false}
          style={{ marginBottom: 16 }}
        />

        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          <TabPane tab={<Space>待审批 <Badge count={pendingCount} showZero color="#faad14" /></Space>} key="pending" />
          <TabPane tab="已批准" key="已批准" />
          <TabPane tab="已拒绝" key="已拒绝" />
          <TabPane tab="全部" key="all" />
        </Tabs>

        <Table
          columns={columns}
          dataSource={filteredApprovals}
          rowKey="id"
          bordered
          pagination={{ pageSize: 10, showSizeChanger: true }}
          scroll={{ x: 1200 }}
        />
      </Card>

      <Drawer
        title="审批详情"
        placement="right"
        width={820}
        open={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        extra={
          selectedApproval?.status === '待审批' && (
            <Space>
              <Button type="primary" icon={<CheckOutlined />} onClick={() => {
                handleApprove(selectedApproval)
              }}>
                通过审批
              </Button>
              <Button danger icon={<CloseOutlined />} onClick={() => openRejectModal(selectedApproval)}>
                拒绝
              </Button>
            </Space>
          )
        }
      >
        {selectedApproval && (
          <>
            <Descriptions title="审批记录" bordered column={2} size="small" style={{ marginBottom: 20 }}>
              <Descriptions.Item label="审批编号">#{selectedApproval.id}</Descriptions.Item>
              <Descriptions.Item label="审批类型">
                <Tag color="blue">{selectedApproval.type}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="关联编号">#{selectedApproval.relatedId}</Descriptions.Item>
              <Descriptions.Item label="当前状态">
                <Tag color={selectedApproval.status === '已批准' ? 'green' : selectedApproval.status === '已拒绝' ? 'red' : 'orange'}>
                  {selectedApproval.status}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="申请人">
                <Space>
                  <Avatar size={22} icon={<UserOutlined />} />
                  <span>{selectedApproval.applicant || '-'}</span>
                  <span style={{ color: '#888', fontSize: 12 }}>
                    （{selectedApproval.applicantRole || '-'}）
                  </span>
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label="审批人">
                {selectedApproval.approver
                  ? <span><strong style={{ color: '#1890ff' }}>{selectedApproval.approver}</strong></span>
                  : <span style={{ color: '#bbb' }}>尚未处理</span>}
              </Descriptions.Item>
              <Descriptions.Item label="申请时间">
                {dayjs(selectedApproval.createdAt).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
              <Descriptions.Item label="审批时间">
                {selectedApproval.approvalAt
                  ? dayjs(selectedApproval.approvalAt).format('YYYY-MM-DD HH:mm:ss')
                  : <span style={{ color: '#bbb' }}>-</span>}
              </Descriptions.Item>
              {selectedApproval.approvalComment && (
                <Descriptions.Item label="审批意见" span={2}>
                  {selectedApproval.approvalComment}
                </Descriptions.Item>
              )}
            </Descriptions>

            <Divider orientation="left" plain style={{ fontSize: 14 }}>
              <strong>业务数据详情</strong>
            </Divider>

            {renderRelatedData()}
          </>
        )}
      </Drawer>

      <Modal
        title="拒绝审批"
        open={isRejectModalOpen}
        onCancel={() => {
          setIsRejectModalOpen(false)
          rejectForm.resetFields()
        }}
        onOk={handleRejectConfirm}
        okText="确认拒绝"
        cancelText="取消"
        okButtonProps={{ danger: true }}
        destroyOnClose
      >
        <Form form={rejectForm} layout="vertical">
          <Alert
            message={selectedApproval ? (
              <>
                拒绝 <Tag color="orange">{selectedApproval.type}</Tag> 审批：
                <strong>#{selectedApproval.relatedId}</strong>
                {selectedApproval.applicant && `（申请人：${selectedApproval.applicant}）`}
              </>
            ) : ''}
            type="warning"
            showIcon
            style={{ marginBottom: 16 }}
          />
          <div style={{ marginBottom: 12, fontSize: 12, color: '#888' }}>
            操作人：<strong>{currentUser?.name || '-'}</strong>
          </div>
          <Form.Item
            name="comment"
            label="拒绝原因"
            rules={[{ required: true, message: '请输入拒绝原因' }]}
          >
            <TextArea rows={5} placeholder="请输入拒绝此申请的原因，将通知给申请人" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

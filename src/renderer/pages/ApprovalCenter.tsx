import { useState, useEffect } from 'react'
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
  Drawer
} from 'antd'
import {
  CheckOutlined,
  CloseOutlined,
  EyeOutlined
} from '@ant-design/icons'
import { api, useAppStore } from '../store/appStore'
import dayjs from 'dayjs'

const { Option } = Select
const { TabPane } = Tabs
const { TextArea } = Input

export default function ApprovalCenter() {
  const [approvals, setApprovals] = useState<any[]>([])
  const [activeTab, setActiveTab] = useState('pending')
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [selectedApproval, setSelectedApproval] = useState<any>(null)
  const [relatedData, setRelatedData] = useState<any>(null)
  const [form] = Form.useForm()
  const currentUser = useAppStore((state) => state.currentUser)

  useEffect(() => {
    fetchData()
  }, [activeTab])

  const fetchData = async () => {
    try {
      let data
      if (activeTab === 'pending') {
        data = await api.approval.getPending()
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

  const handleApprove = (record: any) => {
    Modal.confirm({
      title: '审批通过',
      content: '确定要通过此审批吗？',
      onOk: async () => {
        try {
          await api.approval.approve(record.id, currentUser?.name || '馆长')
          message.success('审批通过')
          fetchData()
        } catch (e) {
          message.error('操作失败')
        }
      }
    })
  }

  const handleReject = (record: any) => {
    setSelectedApproval(record)
    form.resetFields()
    Modal.confirm({
      title: '拒绝审批',
      content: (
        <Form form={form} layout="vertical">
          <Form.Item
            name="comment"
            label="拒绝原因"
            rules={[{ required: true, message: '请输入拒绝原因' }]}
          >
            <TextArea rows={4} placeholder="请输入拒绝原因" />
          </Form.Item>
        </Form>
      ),
      onOk: async () => {
        try {
          const values = await form.validateFields()
          await api.approval.reject(record.id, currentUser?.name || '馆长', values.comment)
          message.success('已拒绝')
          fetchData()
        } catch (e) {
          message.error('操作失败')
        }
      }
    })
  }

  const columns = [
    {
      title: '审批类型',
      dataIndex: 'type',
      render: (type: string) => {
        const colors: Record<string, string> = {
          '投喂计划': 'blue',
          '展池分配': 'green',
          '调班申请': 'orange'
        }
        return <Tag color={colors[type]}>{type}</Tag>
      }
    },
    {
      title: '关联编号',
      dataIndex: 'relatedId'
    },
    {
      title: '申请人',
      dataIndex: 'applicant'
    },
    {
      title: '申请人角色',
      dataIndex: 'applicantRole'
    },
    {
      title: '状态',
      dataIndex: 'status',
      render: (status: string) => {
        const colors: Record<string, string> = {
          '待审批': 'orange',
          '已批准': 'green',
          '已拒绝': 'red',
          '已调整': 'blue'
        }
        return <Tag color={colors[status]}>{status}</Tag>
      }
    },
    {
      title: '调整说明',
      dataIndex: 'adjustmentNote',
      ellipsis: true,
      render: (note: string) => note || '-'
    },
    {
      title: '审批人',
      dataIndex: 'approver',
      render: (approver: string) => approver || '-'
    },
    {
      title: '审批时间',
      dataIndex: 'approvalAt',
      render: (t: string) => t ? dayjs(t).format('YYYY-MM-DD HH:mm') : '-'
    },
    {
      title: '申请时间',
      dataIndex: 'createdAt',
      render: (t: string) => dayjs(t).format('YYYY-MM-DD HH:mm')
    },
    {
      title: '操作',
      key: 'action',
      width: 220,
      render: (_: any, record: any) => (
        <Space>
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => handleViewDetail(record)}
          >
            详情
          </Button>
          {record.status === '待审批' && (
            <>
              <Button
                type="link"
                icon={<CheckOutlined />}
                onClick={() => handleApprove(record)}
              >
                通过
              </Button>
              <Button
                type="link"
                danger
                icon={<CloseOutlined />}
                onClick={() => handleReject(record)}
              >
                拒绝
              </Button>
            </>
          )}
        </Space>
      )
    }
  ]

  const renderRelatedData = () => {
    if (!relatedData) return null

    if (selectedApproval?.type === '投喂计划') {
      return (
        <Descriptions title="投喂计划详情" bordered column={2}>
          <Descriptions.Item label="动物">{relatedData.animal?.name}</Descriptions.Item>
          <Descriptions.Item label="种类">{relatedData.animal?.species}</Descriptions.Item>
          <Descriptions.Item label="投喂时间">{dayjs(relatedData.feedingTime).format('YYYY-MM-DD HH:mm')}</Descriptions.Item>
          <Descriptions.Item label="食物类型">{relatedData.foodType}</Descriptions.Item>
          <Descriptions.Item label="投喂量">{relatedData.foodAmount} kg</Descriptions.Item>
          <Descriptions.Item label="状态">{relatedData.status}</Descriptions.Item>
          <Descriptions.Item label="备注" span={2}>{relatedData.notes || '-'}</Descriptions.Item>
        </Descriptions>
      )
    } else if (selectedApproval?.type === '展池分配') {
      return (
        <Descriptions title="展池分配详情" bordered column={2}>
          <Descriptions.Item label="动物">{relatedData.animal?.name}</Descriptions.Item>
          <Descriptions.Item label="种类">{relatedData.animal?.species}</Descriptions.Item>
          <Descriptions.Item label="健康状况">{relatedData.animal?.healthStatus}</Descriptions.Item>
          <Descriptions.Item label="是否孕期">{relatedData.animal?.isPregnant ? '是' : '否'}</Descriptions.Item>
          <Descriptions.Item label="分配展池">{relatedData.pool?.name}</Descriptions.Item>
          <Descriptions.Item label="展池类型">{relatedData.pool?.poolType}</Descriptions.Item>
          <Descriptions.Item label="开始时间">{dayjs(relatedData.startDate).format('YYYY-MM-DD HH:mm')}</Descriptions.Item>
          <Descriptions.Item label="结束时间">{dayjs(relatedData.endDate).format('YYYY-MM-DD HH:mm')}</Descriptions.Item>
          <Descriptions.Item label="备注" span={2}>{relatedData.notes || '-'}</Descriptions.Item>
        </Descriptions>
      )
    } else if (selectedApproval?.type === '调班申请') {
      return (
        <Descriptions title="调班申请详情" bordered column={2}>
          <Descriptions.Item label="申请人">{relatedData.applicant?.name}</Descriptions.Item>
          <Descriptions.Item label="目标员工">{relatedData.targetEmployee?.name || '-'}</Descriptions.Item>
          <Descriptions.Item label="原日期">{dayjs(relatedData.originalDate).format('YYYY-MM-DD')}</Descriptions.Item>
          <Descriptions.Item label="目标日期">{dayjs(relatedData.targetDate).format('YYYY-MM-DD')}</Descriptions.Item>
          <Descriptions.Item label="原班次">{relatedData.originalShift}</Descriptions.Item>
          <Descriptions.Item label="目标班次">{relatedData.targetShift}</Descriptions.Item>
          <Descriptions.Item label="原因" span={2}>{relatedData.reason}</Descriptions.Item>
        </Descriptions>
      )
    }
    return null
  }

  return (
    <div className="page-container">
      <Card>
        <div className="card-header">
          <h2>审批中心</h2>
        </div>

        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          <TabPane tab="待审批" key="pending" />
          <TabPane tab="已批准" key="已批准" />
          <TabPane tab="已拒绝" key="已拒绝" />
          <TabPane tab="全部" key="all" />
        </Tabs>

        <Table
          columns={columns}
          dataSource={approvals}
          rowKey="id"
          bordered
        />
      </Card>

      <Drawer
        title="审批详情"
        placement="right"
        width={700}
        open={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        extra={
          selectedApproval?.status === '待审批' && (
            <Space>
              <Button type="primary" onClick={() => handleApprove(selectedApproval)}>
                通过
              </Button>
              <Button danger onClick={() => handleReject(selectedApproval)}>
                拒绝
              </Button>
            </Space>
          )
        }
      >
        {selectedApproval && (
          <>
            <Descriptions title="审批信息" bordered column={2} style={{ marginBottom: 20 }}>
              <Descriptions.Item label="审批类型">{selectedApproval.type}</Descriptions.Item>
              <Descriptions.Item label="关联编号">{selectedApproval.relatedId}</Descriptions.Item>
              <Descriptions.Item label="申请人">{selectedApproval.applicant}</Descriptions.Item>
              <Descriptions.Item label="申请人角色">{selectedApproval.applicantRole}</Descriptions.Item>
              <Descriptions.Item label="状态">{selectedApproval.status}</Descriptions.Item>
              <Descriptions.Item label="申请时间">{dayjs(selectedApproval.createdAt).format('YYYY-MM-DD HH:mm')}</Descriptions.Item>
              {selectedApproval.adjustmentNote && (
                <Descriptions.Item label="调整说明" span={2}>
                  {selectedApproval.adjustmentNote}
                </Descriptions.Item>
              )}
              {selectedApproval.approvalComment && (
                <Descriptions.Item label="审批意见" span={2}>
                  {selectedApproval.approvalComment}
                </Descriptions.Item>
              )}
            </Descriptions>

            {renderRelatedData()}
          </>
        )}
      </Drawer>
    </div>
  )
}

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
  Descriptions,
  Drawer,
  Alert,
  Input
} from 'antd'
import {
  SyncOutlined,
  CheckOutlined,
  FormOutlined,
  EyeOutlined
} from '@ant-design/icons'
import { api, useAppStore } from '../store/appStore'
import dayjs from 'dayjs'

const { Option } = Select

export default function PoolAssignment() {
  const [assignments, setAssignments] = useState<any[]>([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false)
  const [selectedAssignment, setSelectedAssignment] = useState<any>(null)
  const [pools, setPools] = useState<any[]>([])
  const [form] = Form.useForm()
  const currentUser = useAppStore((state) => state.currentUser)

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async (params?: any) => {
    try {
      const [data, poolList] = await Promise.all([
        api.poolAssignment.getAll(params),
        api.pool.getAll()
      ])
      setAssignments(data)
      setPools(poolList)
    } catch (e) {
      message.error('获取数据失败')
    }
  }

  const handleGenerate = async () => {
    try {
      setIsGenerating(true)
      await api.poolAssignment.generate()
      message.success('展池分配方案生成成功，请等待馆长审批')
      fetchData()
    } catch (e) {
      message.error('生成失败')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleViewDetail = (record: any) => {
    setSelectedAssignment(record)
    setIsDetailOpen(true)
  }

  const handleRequestAdjust = (record: any) => {
    setSelectedAssignment(record)
    form.setFieldsValue({
      poolId: record.poolId,
      note: ''
    })
    setIsAdjustModalOpen(true)
  }

  const handleAdjustSubmit = async (values: any) => {
    try {
      const approvals = await api.approval.getAll({ type: '展池分配' })
      const relatedApproval = approvals.find((a: any) => a.relatedId === selectedAssignment.id)

      const targetPool = pools.find(p => p.id === values.poolId)
      const pendingData = {
        poolId: values.poolId,
        notes: values.note,
        summary: `${selectedAssignment.animal?.name} 调整至 ${targetPool?.name || '未知展池'}`
      }

      if (relatedApproval) {
        await api.approval.requestAdjustment(
          relatedApproval.id,
          values.note,
          currentUser?.name || '员工',
          pendingData
        )
      } else {
        message.warning('未找到关联审批记录，已直接创建调整审批')
        await api.approval.requestAdjustment(
          selectedAssignment.id,
          values.note,
          currentUser?.name || '员工',
          pendingData
        )
      }

      message.success('调整申请已提交，等待馆长审批后生效')
      setIsAdjustModalOpen(false)
      fetchData()
    } catch (e) {
      message.error('提交失败')
    }
  }

  const columns = [
    {
      title: '动物',
      dataIndex: 'animal',
      render: (animal: any) => animal?.name || '-'
    },
    {
      title: '种类',
      dataIndex: 'animal',
      render: (animal: any) => animal?.species || '-'
    },
    {
      title: '健康状况',
      dataIndex: 'animal',
      render: (animal: any) => {
        if (!animal) return '-'
        const colors: Record<string, string> = {
          '健康': 'green',
          '亚健康': 'yellow',
          '患病': 'red',
          '孕期': 'purple'
        }
        return (
          <Space>
            <Tag color={colors[animal.healthStatus]}>{animal.healthStatus}</Tag>
            {animal.isPregnant && <Tag color="purple">孕期</Tag>}
          </Space>
        )
      }
    },
    {
      title: '分配展池',
      dataIndex: 'pool',
      render: (pool: any) => pool?.name || '-'
    },
    {
      title: '展池类型',
      dataIndex: 'pool',
      render: (pool: any) => {
        if (!pool) return '-'
        const colors: Record<string, string> = {
          '淡水': 'blue',
          '海水': 'cyan',
          '特殊展区': 'purple',
          '隔离区': 'red'
        }
        return <Tag color={colors[pool.poolType]}>{pool.poolType}</Tag>
      }
    },
    {
      title: '开始时间',
      dataIndex: 'startDate',
      render: (t: string) => dayjs(t).format('YYYY-MM-DD HH:mm')
    },
    {
      title: '结束时间',
      dataIndex: 'endDate',
      render: (t: string) => dayjs(t).format('YYYY-MM-DD HH:mm')
    },
    {
      title: '状态',
      dataIndex: 'status',
      render: (status: string) => {
        const colors: Record<string, string> = {
          '待审批': 'orange',
          '已批准': 'green',
          '已拒绝': 'red',
          '已执行': 'blue'
        }
        return <Tag color={colors[status]}>{status}</Tag>
      }
    },
    {
      title: '备注',
      dataIndex: 'notes',
      ellipsis: true
    },
    {
      title: '操作',
      key: 'action',
      width: 200,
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
            <Button
              type="link"
              icon={<FormOutlined />}
              onClick={() => handleRequestAdjust(record)}
            >
              申请调整
            </Button>
          )}
        </Space>
      )
    }
  ]

  return (
    <div className="page-container">
      <Card>
        <div className="card-header">
          <h2>展池分配管理</h2>
          <Button
            type="primary"
            icon={<SyncOutlined />}
            loading={isGenerating}
            onClick={handleGenerate}
          >
            生成展池分配方案
          </Button>
        </div>

        <Alert
          message="分配规则说明"
          description="1. 孕期和患病个体自动分配至隔离区；2. 两次展示之间预留至少2小时清污时间；3. 根据客流密度自动调整热门展区动物展示时间"
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
        />

        <Table
          columns={columns}
          dataSource={assignments}
          rowKey="id"
          bordered
        />
      </Card>

      <Drawer
        title="分配详情"
        placement="right"
        width={500}
        open={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
      >
        {selectedAssignment && (
          <>
            <Descriptions title="动物信息" bordered column={1}>
              <Descriptions.Item label="名称">{selectedAssignment.animal?.name}</Descriptions.Item>
              <Descriptions.Item label="种类">{selectedAssignment.animal?.species}</Descriptions.Item>
              <Descriptions.Item label="健康状况">{selectedAssignment.animal?.healthStatus}</Descriptions.Item>
              <Descriptions.Item label="是否孕期">{selectedAssignment.animal?.isPregnant ? '是' : '否'}</Descriptions.Item>
            </Descriptions>
            <Descriptions title="展池信息" bordered column={1} style={{ marginTop: 20 }}>
              <Descriptions.Item label="展池名称">{selectedAssignment.pool?.name}</Descriptions.Item>
              <Descriptions.Item label="展池类型">{selectedAssignment.pool?.poolType}</Descriptions.Item>
              <Descriptions.Item label="容量">{selectedAssignment.pool?.capacity} m³</Descriptions.Item>
              <Descriptions.Item label="状态">{selectedAssignment.pool?.status}</Descriptions.Item>
            </Descriptions>
            <Descriptions title="分配信息" bordered column={1} style={{ marginTop: 20 }}>
              <Descriptions.Item label="开始时间">{dayjs(selectedAssignment.startDate).format('YYYY-MM-DD HH:mm')}</Descriptions.Item>
              <Descriptions.Item label="结束时间">{dayjs(selectedAssignment.endDate).format('YYYY-MM-DD HH:mm')}</Descriptions.Item>
              <Descriptions.Item label="状态">{selectedAssignment.status}</Descriptions.Item>
              <Descriptions.Item label="备注">{selectedAssignment.notes || '-'}</Descriptions.Item>
            </Descriptions>
          </>
        )}
      </Drawer>

      <Modal
        title="申请调整展池分配"
        open={isAdjustModalOpen}
        onCancel={() => setIsAdjustModalOpen(false)}
        footer={null}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleAdjustSubmit}
        >
          {selectedAssignment && (
            <p style={{ marginBottom: 16 }}>
              调整：{selectedAssignment.animal?.name} 的展池分配
            </p>
          )}
          <Form.Item
            name="poolId"
            label="重新分配至"
            rules={[{ required: true, message: '请选择展池' }]}
          >
            <Select placeholder="请选择展池">
              {pools.map(pool => (
                <Option key={pool.id} value={pool.id}>
                  {pool.name} ({pool.poolType})
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="note"
            label="调整说明"
            rules={[{ required: true, message: '请输入调整说明' }]}
          >
            <Input.TextArea rows={4} placeholder="请说明调整原因" />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">提交申请</Button>
              <Button onClick={() => setIsAdjustModalOpen(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

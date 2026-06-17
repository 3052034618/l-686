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
  DatePicker,
  InputNumber,
  Input
} from 'antd'
import {
  SyncOutlined,
  CheckOutlined,
  CloseOutlined,
  EditOutlined,
  FormOutlined
} from '@ant-design/icons'
import { api } from '../store/appStore'
import dayjs from 'dayjs'

const { Option } = Select
const { RangePicker } = DatePicker

export default function FeedingPlan() {
  const [plans, setPlans] = useState<any[]>([])
  const [animals, setAnimals] = useState<any[]>([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<any>(null)
  const [form] = Form.useForm()
  const [filterForm] = Form.useForm()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async (params?: any) => {
    try {
      const [planList, animalList] = await Promise.all([
        api.feedingPlan.getAll(params),
        api.animal.getAll()
      ])
      setPlans(planList)
      setAnimals(animalList)
    } catch (e) {
      message.error('获取数据失败')
    }
  }

  const handleGenerate = async () => {
    try {
      setIsGenerating(true)
      const today = dayjs().format('YYYY-MM-DD')
      await api.feedingPlan.generate(today)
      message.success('投喂计划生成成功，请等待馆长审批')
      fetchData()
    } catch (e) {
      message.error('生成失败')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleConfirm = async (id: number) => {
    try {
      await api.feedingPlan.confirm(id, '饲养员')
      message.success('已确认执行')
      fetchData()
    } catch (e) {
      message.error('确认失败')
    }
  }

  const handleCancel = async (id: number) => {
    Modal.confirm({
      title: '取消投喂计划',
      content: '请输入取消原因：',
      onOk: async () => {
        try {
          await api.feedingPlan.cancel(id, '饲养员取消')
          message.success('已取消')
          fetchData()
        } catch (e) {
          message.error('取消失败')
        }
      }
    })
  }

  const handleRequestAdjust = (record: any) => {
    setSelectedPlan(record)
    form.setFieldsValue({
      note: ''
    })
    setIsAdjustModalOpen(true)
  }

  const handleAdjustSubmit = async (values: any) => {
    try {
      const approval = await api.approval.getAll({ type: '投喂计划' })
      const relatedApproval = approval.find((a: any) => a.relatedId === selectedPlan.id)
      if (relatedApproval) {
        await api.approval.requestAdjustment(relatedApproval.id, values.note, '饲养员')
        message.success('调整申请已提交，等待审批')
      }
      setIsAdjustModalOpen(false)
      fetchData()
    } catch (e) {
      message.error('提交失败')
    }
  }

  const handleFilter = (values: any) => {
    const params: any = {}
    if (values.status) params.status = values.status
    if (values.dateRange) {
      params.startDate = values.dateRange[0].format('YYYY-MM-DD')
      params.endDate = values.dateRange[1].format('YYYY-MM-DD')
    }
    fetchData(params)
  }

  const columns = [
    {
      title: '计划日期',
      dataIndex: 'planDate',
      render: (t: string) => dayjs(t).format('YYYY-MM-DD')
    },
    {
      title: '投喂时间',
      dataIndex: 'feedingTime',
      render: (t: string) => dayjs(t).format('HH:mm')
    },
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
      title: '食物类型',
      dataIndex: 'foodType'
    },
    {
      title: '投喂量(kg)',
      dataIndex: 'foodAmount'
    },
    {
      title: '状态',
      dataIndex: 'status',
      render: (status: string) => {
        const colors: Record<string, string> = {
          '待执行': 'blue',
          '已执行': 'green',
          '已取消': 'red'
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
      width: 220,
      render: (_: any, record: any) => (
        <Space>
          {record.status === '待执行' && (
            <>
              <Button
                type="link"
                icon={<CheckOutlined />}
                onClick={() => handleConfirm(record.id)}
              >
                确认执行
              </Button>
              <Button
                type="link"
                icon={<FormOutlined />}
                onClick={() => handleRequestAdjust(record)}
              >
                申请调整
              </Button>
              <Button
                type="link"
                danger
                icon={<CloseOutlined />}
                onClick={() => handleCancel(record.id)}
              >
                取消
              </Button>
            </>
          )}
        </Space>
      )
    }
  ]

  return (
    <div className="page-container">
      <Card>
        <div className="card-header">
          <h2>投喂计划管理</h2>
          <Space>
            <Button
              type="primary"
              icon={<SyncOutlined />}
              loading={isGenerating}
              onClick={handleGenerate}
            >
              生成今日投喂计划
            </Button>
          </Space>
        </div>

        <Card size="small" style={{ marginBottom: 16 }}>
          <Form
            form={filterForm}
            layout="inline"
            onFinish={handleFilter}
          >
            <Form.Item name="status" label="状态">
              <Select placeholder="全部" style={{ width: 150 }} allowClear>
                <Option value="待执行">待执行</Option>
                <Option value="已执行">已执行</Option>
                <Option value="已取消">已取消</Option>
              </Select>
            </Form.Item>
            <Form.Item name="dateRange" label="日期范围">
              <RangePicker />
            </Form.Item>
            <Form.Item>
              <Space>
                <Button type="primary" htmlType="submit">查询</Button>
                <Button onClick={() => { filterForm.resetFields(); fetchData() }}>重置</Button>
              </Space>
            </Form.Item>
          </Form>
        </Card>

        <Table
          columns={columns}
          dataSource={plans}
          rowKey="id"
          bordered
        />
      </Card>

      <Modal
        title="申请调整投喂计划"
        open={isAdjustModalOpen}
        onCancel={() => setIsAdjustModalOpen(false)}
        footer={null}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleAdjustSubmit}
        >
          {selectedPlan && (
            <p style={{ marginBottom: 16 }}>
              申请调整：{selectedPlan.animal?.name} - {dayjs(selectedPlan.feedingTime).format('YYYY-MM-DD HH:mm')}
            </p>
          )}
          <Form.Item
            name="note"
            label="调整说明"
            rules={[{ required: true, message: '请输入调整说明' }]}
          >
            <Input.TextArea rows={4} placeholder="请详细说明调整原因和调整方案" />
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

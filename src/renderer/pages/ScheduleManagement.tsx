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
  Row,
  Col,
  Tabs,
  List,
  Avatar,
  Input,
  Alert
} from 'antd'
import {
  SyncOutlined,
  PlusOutlined,
  CheckOutlined,
  CloseOutlined,
  UserOutlined,
  CalendarOutlined
} from '@ant-design/icons'
import { api, useAppStore } from '../store/appStore'
import dayjs from 'dayjs'

const { Option } = Select
const { RangePicker } = DatePicker
const { TabPane } = Tabs
const { TextArea } = Input

export default function ScheduleManagement() {
  const [schedules, setSchedules] = useState<any[]>([])
  const [employees, setEmployees] = useState<any[]>([])
  const [shiftRequests, setShiftRequests] = useState<any[]>([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false)
  const [activeTab, setActiveTab] = useState('schedule')
  const [selectedDate, setSelectedDate] = useState<any>([
    dayjs().startOf('week'),
    dayjs().endOf('week')
  ])
  const [form] = Form.useForm()
  const currentUser = useAppStore((state) => state.currentUser)

  useEffect(() => {
    fetchData()
  }, [selectedDate, activeTab])

  const fetchData = async () => {
    try {
      const params = {
        startDate: selectedDate[0].format('YYYY-MM-DD'),
        endDate: selectedDate[1].format('YYYY-MM-DD')
      }

      const [scheduleList, employeeList, requestList] = await Promise.all([
        api.schedule.getAll(params),
        api.employee.getAll(),
        api.schedule.getShiftChangeRequests()
      ])

      setSchedules(scheduleList)
      setEmployees(employeeList)
      setShiftRequests(requestList)
    } catch (e) {
      message.error('获取数据失败')
    }
  }

  const handleGenerate = async () => {
    try {
      setIsGenerating(true)
      await api.schedule.generate(
        selectedDate[0].format('YYYY-MM-DD'),
        selectedDate[1].format('YYYY-MM-DD')
      )
      message.success('排班生成成功')
      fetchData()
    } catch (e) {
      message.error('生成失败')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleRequestShiftChange = () => {
    form.resetFields()
    if (currentUser?.id) {
      form.setFieldsValue({ applicantId: currentUser.id })
    }
    setIsRequestModalOpen(true)
  }

  const handleRequestSubmit = async (values: any) => {
    try {
      await api.schedule.createShiftChangeRequest({
        ...values,
        applicantId: currentUser?.id || 1
      })
      message.success('调班申请已提交，等待审批')
      setIsRequestModalOpen(false)
      fetchData()
    } catch (e) {
      message.error('提交失败')
    }
  }

  const handleApproveRequest = async (record: any) => {
    try {
      await api.schedule.approveShiftChange(record.id, currentUser?.id || 1)
      message.success('已批准')
      fetchData()
    } catch (e) {
      message.error('操作失败')
    }
  }

  const handleRejectRequest = (record: any) => {
    Modal.confirm({
      title: '拒绝调班申请',
      content: (
        <TextArea
          id="rejectReason"
          rows={4}
          placeholder="请输入拒绝原因"
          style={{ marginTop: 10 }}
        />
      ),
      onOk: async () => {
        const input = document.getElementById('rejectReason') as HTMLTextAreaElement
        try {
          await api.schedule.rejectShiftChange(record.id, currentUser?.id || 1, input?.value || '无')
          message.success('已拒绝')
          fetchData()
        } catch (e) {
          message.error('操作失败')
        }
      }
    })
  }

  const getShiftColor = (shiftType: string) => {
    const colors: Record<string, string> = {
      '早班': 'blue',
      '中班': 'green',
      '晚班': 'orange',
      '休息': 'default'
    }
    return colors[shiftType]
  }

  const scheduleColumns = [
    {
      title: '员工',
      dataIndex: 'employee',
      render: (employee: any) => (
        <Space>
          <Avatar icon={<UserOutlined />} />
          {employee?.name}
        </Space>
      )
    },
    {
      title: '日期',
      dataIndex: 'date',
      render: (t: string) => dayjs(t).format('YYYY-MM-DD')
    },
    {
      title: '班次',
      dataIndex: 'shiftType',
      render: (type: string) => <Tag color={getShiftColor(type)}>{type}</Tag>
    },
    {
      title: '开始时间',
      dataIndex: 'startTime',
      render: (t: string) => t ? dayjs(t).format('HH:mm') : '-'
    },
    {
      title: '结束时间',
      dataIndex: 'endTime',
      render: (t: string) => t ? dayjs(t).format('HH:mm') : '-'
    },
    {
      title: '负责区域',
      dataIndex: 'zone',
      render: (zone: string) => zone || '-'
    },
    {
      title: '备注',
      dataIndex: 'notes',
      ellipsis: true
    }
  ]

  const requestColumns = [
    {
      title: '申请人',
      dataIndex: 'applicant',
      render: (applicant: any) => applicant?.name
    },
    {
      title: '原日期',
      dataIndex: 'originalDate',
      render: (t: string) => dayjs(t).format('YYYY-MM-DD')
    },
    {
      title: '原班次',
      dataIndex: 'originalShift',
      render: (type: string) => <Tag color={getShiftColor(type)}>{type}</Tag>
    },
    {
      title: '目标日期',
      dataIndex: 'targetDate',
      render: (t: string) => dayjs(t).format('YYYY-MM-DD')
    },
    {
      title: '目标班次',
      dataIndex: 'targetShift',
      render: (type: string) => <Tag color={getShiftColor(type)}>{type}</Tag>
    },
    {
      title: '对班员工',
      dataIndex: 'targetEmployee',
      render: (employee: any) => employee?.name || '-'
    },
    {
      title: '原因',
      dataIndex: 'reason',
      ellipsis: true
    },
    {
      title: '状态',
      dataIndex: 'status',
      render: (status: string) => {
        const colors: Record<string, string> = {
          '待审批': 'orange',
          '已批准': 'green',
          '已拒绝': 'red'
        }
        return <Tag color={colors[status]}>{status}</Tag>
      }
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      render: (_: any, record: any) => (
        record.status === '待审批' && (
          <Space>
            <Button
              type="link"
              icon={<CheckOutlined />}
              onClick={() => handleApproveRequest(record)}
            >
              批准
            </Button>
            <Button
              type="link"
              danger
              icon={<CloseOutlined />}
              onClick={() => handleRejectRequest(record)}
            >
              拒绝
            </Button>
          </Space>
        )
      )
    }
  ]

  const scheduleByDate = schedules.reduce((acc: any, schedule: any) => {
    const date = dayjs(schedule.date).format('YYYY-MM-DD')
    if (!acc[date]) acc[date] = []
    acc[date].push(schedule)
    return acc
  }, {})

  return (
    <div className="page-container">
      <Card>
        <div className="card-header">
          <h2>排班管理</h2>
          <Space>
            <RangePicker
              value={selectedDate}
              onChange={(dates) => dates && setSelectedDate(dates)}
            />
            <Button
              type="primary"
              icon={<SyncOutlined />}
              loading={isGenerating}
              onClick={handleGenerate}
            >
              自动生成排班
            </Button>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={handleRequestShiftChange}
            >
              申请调班
            </Button>
          </Space>
        </div>

        <Alert
          message="排班规则说明"
          description="1. 根据技能等级分配工作区域；2. 每人每周至少休息1-2天；3. 连续工作不超过3天；4. 高技能等级员工优先安排周末高峰时段；5. 节假日排班公平轮换"
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
        />

        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          <TabPane tab="排班表" key="schedule" />
          <TabPane tab="调班申请" key="requests" />
          <TabPane tab="日历视图" key="calendar" />
        </Tabs>

        {activeTab === 'schedule' && (
          <Table
            columns={scheduleColumns}
            dataSource={schedules}
            rowKey="id"
            bordered
          />
        )}

        {activeTab === 'requests' && (
          <Table
            columns={requestColumns}
            dataSource={shiftRequests}
            rowKey="id"
            bordered
          />
        )}

        {activeTab === 'calendar' && (
          <Row gutter={[16, 16]}>
            {Object.entries(scheduleByDate).map(([date, daySchedules]: [string, any]) => (
              <Col span={24} key={date}>
                <Card title={
                  <Space>
                    <CalendarOutlined />
                    {date}
                    <Tag color="blue">{daySchedules.filter((s: any) => s.shiftType !== '休息').length} 人上班</Tag>
                  </Space>
                }>
                  <List
                    grid={{ gutter: 16, xs: 1, sm: 2, md: 3, lg: 4, xl: 6 }}
                    dataSource={daySchedules}
                    renderItem={(schedule: any) => (
                      <List.Item>
                        <Card
                          size="small"
                          style={{
                            borderLeft: `4px solid ${schedule.shiftType === '休息' ? '#d9d9d9' : schedule.shiftType === '早班' ? '#1890ff' : schedule.shiftType === '中班' ? '#52c41a' : '#faad14'}`
                          }}
                        >
                          <Space direction="vertical" style={{ width: '100%' }}>
                            <Space>
                              <Avatar size="small" icon={<UserOutlined />} />
                              <strong>{schedule.employee?.name}</strong>
                            </Space>
                            <Tag color={getShiftColor(schedule.shiftType)}>
                              {schedule.shiftType}
                            </Tag>
                            {schedule.zone && (
                              <span style={{ fontSize: 12, color: '#666' }}>
                                {schedule.zone}
                              </span>
                            )}
                          </Space>
                        </Card>
                      </List.Item>
                    )}
                  />
                </Card>
              </Col>
            ))}
          </Row>
        )}
      </Card>

      <Modal
        title="申请调班"
        open={isRequestModalOpen}
        onCancel={() => setIsRequestModalOpen(false)}
        footer={null}
        width={500}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleRequestSubmit}
        >
          <Alert
            message={
              <Space>
                <UserOutlined />
                <span>
                  申请人：<strong>{currentUser?.name || '未登录'}</strong>
                  {currentUser?.position && `（${currentUser.position}）`}
                </span>
              </Space>
            }
            type="info"
            showIcon={false}
            style={{ marginBottom: 16 }}
          />
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="originalDate"
                label="原日期"
                rules={[{ required: true, message: '请选择原日期' }]}
              >
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="originalShift"
                label="原班次"
                rules={[{ required: true, message: '请选择原班次' }]}
              >
                <Select placeholder="请选择班次">
                  <Option value="早班">早班</Option>
                  <Option value="中班">中班</Option>
                  <Option value="晚班">晚班</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="targetDate"
                label="目标日期"
                rules={[{ required: true, message: '请选择目标日期' }]}
              >
                <DatePicker style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="targetShift"
                label="目标班次"
                rules={[{ required: true, message: '请选择目标班次' }]}
              >
                <Select placeholder="请选择班次">
                  <Option value="早班">早班</Option>
                  <Option value="中班">中班</Option>
                  <Option value="晚班">晚班</Option>
                  <Option value="休息">休息</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="targetEmployeeId"
            label="对班员工（可选）"
          >
            <Select placeholder="请选择对班员工" allowClear>
              {employees.map(emp => (
                <Option key={emp.id} value={emp.id}>{emp.name}</Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="reason"
            label="调班原因"
            rules={[{ required: true, message: '请输入调班原因' }]}
          >
            <TextArea rows={3} placeholder="请详细说明调班原因" />
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">提交申请</Button>
              <Button onClick={() => setIsRequestModalOpen(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

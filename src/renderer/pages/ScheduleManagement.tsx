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
  DatePicker,
  Row,
  Col,
  Tabs,
  List,
  Avatar,
  Input,
  Alert,
  Switch,
  Tooltip,
  Descriptions,
  Drawer
} from 'antd'
import {
  SyncOutlined,
  PlusOutlined,
  CheckOutlined,
  CloseOutlined,
  UserOutlined,
  CalendarOutlined,
  EyeOutlined,
  FilterOutlined
} from '@ant-design/icons'
import { api, useAppStore } from '../store/appStore'
import dayjs, { Dayjs } from 'dayjs'

const { Option } = Select
const { RangePicker, MonthPicker } = DatePicker
const { TabPane } = Tabs
const { TextArea } = Input

export default function ScheduleManagement() {
  const [allSchedules, setAllSchedules] = useState<any[]>([])
  const [employees, setEmployees] = useState<any[]>([])
  const [shiftRequests, setShiftRequests] = useState<any[]>([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [isRequestModalOpen, setIsRequestModalOpen] = useState(false)
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [selectedRequest, setSelectedRequest] = useState<any>(null)
  const [activeTab, setActiveTab] = useState('schedule')
  const [onlyMine, setOnlyMine] = useState(true)
  const [selectedDate, setSelectedDate] = useState<any>([
    dayjs().startOf('week'),
    dayjs().endOf('week')
  ])
  const [requestStatus, setRequestStatus] = useState<string>('all')
  const [form] = Form.useForm()
  const [rejectForm] = Form.useForm()
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false)
  const currentUser = useAppStore((state) => state.currentUser)

  const schedules = useMemo(() => {
    if (!onlyMine || !currentUser?.id) return allSchedules
    return allSchedules.filter(s => s.employeeId === currentUser.id)
  }, [allSchedules, onlyMine, currentUser?.id])

  const mySchedulesForPicker = useMemo(() => {
    if (!currentUser?.id) return []
    return allSchedules
      .filter(s => s.employeeId === currentUser.id && s.shiftType !== '休息')
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
  }, [allSchedules, currentUser?.id])

  const filteredRequests = useMemo(() => {
    if (requestStatus === 'all') return shiftRequests
    return shiftRequests.filter(r => r.status === requestStatus)
  }, [shiftRequests, requestStatus])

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

      setAllSchedules(scheduleList)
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
    if (mySchedulesForPicker.length === 0) {
      message.warning('当前时间段内没有您的上班排班可申请调换')
      return
    }
    setIsRequestModalOpen(true)
  }

  const onPickOriginalSchedule = (scheduleId: number) => {
    const picked = allSchedules.find(s => s.id === scheduleId)
    if (picked) {
      form.setFieldsValue({
        originalScheduleId: scheduleId,
        originalDate: dayjs(picked.date),
        originalShift: picked.shiftType
      })
    }
  }

  const handleRequestSubmit = async (values: any) => {
    try {
      const payload = {
        originalDate: dayjs(values.originalDate).format('YYYY-MM-DD'),
        originalShift: values.originalShift,
        targetDate: dayjs(values.targetDate).format('YYYY-MM-DD'),
        targetShift: values.targetShift,
        targetEmployeeId: values.targetEmployeeId || null,
        reason: values.reason,
        applicantId: currentUser?.id || 1
      }
      await api.schedule.createShiftChangeRequest(payload)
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

  const openRejectModal = (record: any) => {
    rejectForm.resetFields()
    setSelectedRequest(record)
    setIsRejectModalOpen(true)
  }

  const handleRejectConfirm = async () => {
    if (!selectedRequest) return
    try {
      const values = await rejectForm.validateFields()
      await api.schedule.rejectShiftChange(selectedRequest.id, currentUser?.id || 1, values.rejectReason)
      message.success('已拒绝')
      rejectForm.resetFields()
      setSelectedRequest(null)
      setIsRejectModalOpen(false)
      fetchData()
    } catch (e: any) {
      if (e?.errorFields) return
      message.error('操作失败')
    }
  }

  const handleViewRequest = (record: any) => {
    setSelectedRequest(record)
    setIsDetailOpen(true)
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
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_: any, record: any) => (
        onlyMine &&
        record.shiftType !== '休息' &&
        <Button type="link" onClick={() => {
          onPickOriginalSchedule(record.id)
          setIsRequestModalOpen(true)
        }}>
          申请调换
        </Button>
      )
    }
  ]

  const requestColumns = [
    {
      title: '申请人',
      dataIndex: 'applicant',
      render: (applicant: any) => applicant?.name || '-',
      width: 90
    },
    {
      title: '原排班',
      key: 'original',
      width: 160,
      render: (_: any, r: any) => (
        <Space direction="vertical" size={2}>
          <span>{dayjs(r.originalDate).format('YYYY-MM-DD')}</span>
          <Tag color={getShiftColor(r.originalShift)}>{r.originalShift}</Tag>
        </Space>
      )
    },
    {
      title: '目标排班',
      key: 'target',
      width: 160,
      render: (_: any, r: any) => (
        <Space direction="vertical" size={2}>
          <span>{dayjs(r.targetDate).format('YYYY-MM-DD')}</span>
          <Tag color={getShiftColor(r.targetShift)}>{r.targetShift}</Tag>
        </Space>
      )
    },
    {
      title: '对班员工',
      dataIndex: 'targetEmployee',
      render: (employee: any) => employee?.name || <span style={{ color: '#999' }}>无(单人调)</span>,
      width: 100
    },
    {
      title: '调班原因',
      dataIndex: 'reason',
      ellipsis: true,
      width: 160
    },
    {
      title: '审批人',
      dataIndex: 'approver',
      render: (approver: any) => approver?.name || <span style={{ color: '#bbb' }}>等待处理</span>,
      width: 90
    },
    {
      title: '处理结果',
      key: 'result',
      width: 220,
      render: (_: any, r: any) => {
        const colors: Record<string, string> = {
          '待审批': 'orange',
          '已批准': 'green',
          '已拒绝': 'red'
        }
        return (
          <Space direction="vertical" size={2}>
            <Tag color={colors[r.status]}>{r.status}</Tag>
            {r.approvalAt && (
              <span style={{ fontSize: 12, color: '#888' }}>
                {dayjs(r.approvalAt).format('MM-DD HH:mm')}
              </span>
            )}
            {r.rejectReason && (
              <Tooltip title={r.rejectReason}>
                <span style={{ fontSize: 12, color: '#ff4d4f', maxWidth: 160 }}>
                  原因: {r.rejectReason.length > 8 ? r.rejectReason.slice(0, 8) + '…' : r.rejectReason}
                </span>
              </Tooltip>
            )}
          </Space>
        )
      }
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      render: (_: any, record: any) => (
        <Space>
          <Button type="link" icon={<EyeOutlined />} onClick={() => handleViewRequest(record)}>
            详情
          </Button>
          {record.status === '待审批' && (
            <>
              <Button type="link" icon={<CheckOutlined />} onClick={() => handleApproveRequest(record)}>
                批准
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
          <TabPane tab={
            <Space>
              调班申请
              <Tag color="orange">{shiftRequests.filter(r => r.status === '待审批').length}</Tag>
            </Space>
          } key="requests" />
          <TabPane tab="日历视图" key="calendar" />
        </Tabs>

        {activeTab === 'schedule' && (
          <>
            <Row style={{ marginBottom: 16 }}>
              <Col>
                <Space>
                  <span style={{ color: '#666' }}>
                    <FilterOutlined /> 视图筛选：
                  </span>
                  <Switch
                    checked={onlyMine}
                    onChange={setOnlyMine}
                    checkedChildren={`只看我自己 (${currentUser?.name || '-'})`}
                    unCheckedChildren="查看全部员工"
                  />
                  <span style={{ color: '#888', fontSize: 12 }}>
                    共 {schedules.length} 条排班记录
                  </span>
                </Space>
              </Col>
            </Row>
            <Table
              columns={scheduleColumns}
              dataSource={schedules}
              rowKey="id"
              bordered
              pagination={{ pageSize: 10, showSizeChanger: true }}
            />
          </>
        )}

        {activeTab === 'requests' && (
          <>
            <Row style={{ marginBottom: 16 }}>
              <Col>
                <Space>
                  <span><FilterOutlined /> 状态筛选：</span>
                  <Select value={requestStatus} onChange={setRequestStatus} style={{ width: 140 }}>
                    <Option value="all">全部</Option>
                    <Option value="待审批">待审批</Option>
                    <Option value="已批准">已批准</Option>
                    <Option value="已拒绝">已拒绝</Option>
                  </Select>
                  <span style={{ color: '#888', fontSize: 12 }}>共 {filteredRequests.length} 条申请</span>
                </Space>
              </Col>
            </Row>
            <Table
              columns={requestColumns}
              dataSource={filteredRequests}
              rowKey="id"
              bordered
              pagination={{ pageSize: 8, showSizeChanger: true }}
            />
          </>
        )}

        {activeTab === 'calendar' && (
          <Row gutter={[16, 16]}>
            {Object.entries(scheduleByDate).length === 0 && (
              <Col span={24}>
                <Alert message="当前时间段暂无排班数据" type="info" />
              </Col>
            )}
            {Object.entries(scheduleByDate).map(([date, daySchedules]: [string, any]) => (
              <Col span={24} key={date}>
                <Card title={
                  <Space>
                    <CalendarOutlined />
                    {date}
                    <Tag color="blue">{daySchedules.filter((s: any) => s.shiftType !== '休息').length} 人上班</Tag>
                    <Tag>{daySchedules.filter((s: any) => s.shiftType === '休息').length} 人休息</Tag>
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
        width={560}
        destroyOnClose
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

          <Form.Item
            name="originalScheduleId"
            label="选择原班次（从您当前排班中选取）"
            rules={[{ required: true, message: '请选择要调换的原排班' }]}
          >
            <Select
              placeholder="选择您要调换的班次"
              onChange={onPickOriginalSchedule}
              showSearch
              optionFilterProp="label"
            >
              {mySchedulesForPicker.length === 0 && (
                <Option disabled value={0} label="当前没有可选班次">
                  当前时间段内没有您的上班排班
                </Option>
              )}
              {mySchedulesForPicker.map(s => (
                <Option
                  key={s.id}
                  value={s.id}
                  label={`${dayjs(s.date).format('MM-DD')} ${s.shiftType} ${s.zone || ''}`}
                >
                  <Space>
                    <Tag color={getShiftColor(s.shiftType)}>{s.shiftType}</Tag>
                    <span>{dayjs(s.date).format('YYYY-MM-DD dddd')}</span>
                    {s.zone && <span style={{ color: '#888' }}>· {s.zone}</span>}
                  </Space>
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="originalDate"
                label="原日期"
                rules={[{ required: true, message: '请选择' }]}
              >
                <DatePicker style={{ width: '100%' }} disabled />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="originalShift"
                label="原班次"
                rules={[{ required: true, message: '请选择' }]}
              >
                <Select disabled>
                  <Option value="早班">早班</Option>
                  <Option value="中班">中班</Option>
                  <Option value="晚班">晚班</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <DividerWithText text="调至" />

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
            label="对班员工（两人互换时选择）"
          >
            <Select placeholder="如果是和某位同事互换，请选择对方" allowClear>
              {employees
                .filter(e => e.status === '在职' && e.id !== currentUser?.id)
                .map(emp => (
                  <Option key={emp.id} value={emp.id}>
                    {emp.name}（{emp.position || emp.department || '员工'}）
                  </Option>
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

          <Form.Item style={{ marginBottom: 0 }}>
            <Space>
              <Button type="primary" htmlType="submit">提交申请</Button>
              <Button onClick={() => setIsRequestModalOpen(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="调班申请详情"
        placement="right"
        width={480}
        open={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
      >
        {selectedRequest && (
          <>
            <Descriptions title="申请信息" bordered column={1} size="small">
              <Descriptions.Item label="申请编号">#{selectedRequest.id}</Descriptions.Item>
              <Descriptions.Item label="申请人">
                <Space>
                  <Avatar size="small" icon={<UserOutlined />} />
                  {selectedRequest.applicant?.name || '-'}
                  {selectedRequest.applicant?.position && `（${selectedRequest.applicant.position}）`}
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label="原排班">
                <Space>
                  <span>{dayjs(selectedRequest.originalDate).format('YYYY-MM-DD dddd')}</span>
                  <Tag color={getShiftColor(selectedRequest.originalShift)}>{selectedRequest.originalShift}</Tag>
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label="目标排班">
                <Space>
                  <span>{dayjs(selectedRequest.targetDate).format('YYYY-MM-DD dddd')}</span>
                  <Tag color={getShiftColor(selectedRequest.targetShift)}>{selectedRequest.targetShift}</Tag>
                </Space>
              </Descriptions.Item>
              <Descriptions.Item label="对班员工">
                {selectedRequest.targetEmployee?.name || '无（单人调班）'}
              </Descriptions.Item>
              <Descriptions.Item label="调班原因">
                {selectedRequest.reason || '-'}
              </Descriptions.Item>
            </Descriptions>

            <DividerWithText text="审批处理" />
            <Descriptions bordered column={1} size="small">
              <Descriptions.Item label="当前状态">
                {selectedRequest.status === '待审批' && <Tag color="orange">待审批</Tag>}
                {selectedRequest.status === '已批准' && <Tag color="green">已批准</Tag>}
                {selectedRequest.status === '已拒绝' && <Tag color="red">已拒绝</Tag>}
              </Descriptions.Item>
              <Descriptions.Item label="审批人">
                {selectedRequest.approver?.name || <span style={{ color: '#bbb' }}>尚未处理</span>}
              </Descriptions.Item>
              <Descriptions.Item label="审批时间">
                {selectedRequest.approvalAt
                  ? dayjs(selectedRequest.approvalAt).format('YYYY-MM-DD HH:mm:ss')
                  : <span style={{ color: '#bbb' }}>-</span>}
              </Descriptions.Item>
              {selectedRequest.rejectReason && (
                <Descriptions.Item label="拒绝原因">
                  <span style={{ color: '#ff4d4f' }}>{selectedRequest.rejectReason}</span>
                </Descriptions.Item>
              )}
              {selectedRequest.approvalComment && (
                <Descriptions.Item label="审批备注">
                  {selectedRequest.approvalComment}
                </Descriptions.Item>
              )}
            </Descriptions>

            <div style={{ marginTop: 24, textAlign: 'right' }}>
              <Space>
                {selectedRequest.status === '待审批' && (
                  <>
                    <Button type="primary" icon={<CheckOutlined />} onClick={() => {
                      handleApproveRequest(selectedRequest)
                      setIsDetailOpen(false)
                    }}>
                      通过审批
                    </Button>
                    <Button danger icon={<CloseOutlined />} onClick={() => {
                      openRejectModal(selectedRequest)
                      setIsDetailOpen(false)
                    }}>
                      拒绝
                    </Button>
                  </>
                )}
                <Button onClick={() => setIsDetailOpen(false)}>关闭</Button>
              </Space>
            </div>
          </>
        )}
      </Drawer>

      <Modal
        title="拒绝调班申请"
        open={isRejectModalOpen}
        onCancel={() => {
          rejectForm.resetFields()
          setIsRejectModalOpen(false)
        }}
        onOk={handleRejectConfirm}
        okText="确认拒绝"
        cancelText="取消"
        okButtonProps={{ danger: true }}
        destroyOnClose
      >
        <Form form={rejectForm} layout="vertical">
          <Alert
            message={selectedRequest ? (
              <>拒绝 <strong>{selectedRequest.applicant?.name || '-'}</strong> 的调班申请（#{selectedRequest.id}）</>
            ) : ''}
            type="warning"
            showIcon
            style={{ marginBottom: 16 }}
          />
          <Form.Item
            name="rejectReason"
            label="拒绝原因"
            rules={[{ required: true, message: '请输入拒绝原因' }]}
          >
            <TextArea rows={4} placeholder="请输入拒绝此调班申请的原因" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

function DividerWithText({ text }: { text: string }) {
  return (
    <Row align="middle" style={{ margin: '8px 0 16px' }}>
      <Col flex={1}><div style={{ height: 1, background: '#f0f0f0' }} /></Col>
      <Col style={{ padding: '0 12px', color: '#999', fontSize: 12 }}>{text}</Col>
      <Col flex={1}><div style={{ height: 1, background: '#f0f0f0' }} /></Col>
    </Row>
  )
}

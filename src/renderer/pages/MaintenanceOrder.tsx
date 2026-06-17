import { useState, useEffect } from 'react'
import {
  Table,
  Button,
  Modal,
  Form,
  Input,
  Select,
  Tag,
  Space,
  message,
  Card,
  Row,
  Col,
  DatePicker,
  InputNumber,
  Descriptions,
  Drawer,
  List,
  Alert
} from 'antd'
import {
  SyncOutlined,
  PlusOutlined,
  EditOutlined,
  CheckCircleOutlined,
  UserOutlined,
  EyeOutlined
} from '@ant-design/icons'
import { api } from '../store/appStore'
import dayjs from 'dayjs'

const { Option } = Select
const { RangePicker } = DatePicker
const { TextArea } = Input

export default function MaintenanceOrder() {
  const [orders, setOrders] = useState<any[]>([])
  const [devices, setDevices] = useState<any[]>([])
  const [isGenerating, setIsGenerating] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [isCompleteOpen, setIsCompleteOpen] = useState(false)
  const [editingOrder, setEditingOrder] = useState<any>(null)
  const [selectedOrder, setSelectedOrder] = useState<any>(null)
  const [form] = Form.useForm()
  const [completeForm] = Form.useForm()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async (params?: any) => {
    try {
      const [orderList, deviceList] = await Promise.all([
        api.maintenanceOrder.getAll(params),
        api.device.getAll()
      ])
      setOrders(orderList)
      setDevices(deviceList)
    } catch (e) {
      message.error('获取数据失败')
    }
  }

  const handleGenerate = async () => {
    try {
      setIsGenerating(true)
      const result = await api.maintenanceOrder.generateAuto()
      message.success(`成功生成 ${result.length} 条维保工单`)
      fetchData()
    } catch (e) {
      message.error('生成失败')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleAdd = () => {
    setEditingOrder(null)
    form.resetFields()
    setIsModalOpen(true)
  }

  const handleEdit = (record: any) => {
    setEditingOrder(record)
    form.setFieldsValue(record)
    setIsModalOpen(true)
  }

  const handleSubmit = async (values: any) => {
    try {
      if (editingOrder) {
        await api.maintenanceOrder.update(editingOrder.id, values)
        message.success('更新成功')
      } else {
        await api.maintenanceOrder.create({
          ...values,
          status: '待分配'
        })
        message.success('创建成功')
      }
      setIsModalOpen(false)
      fetchData()
    } catch (e) {
      message.error('保存失败')
    }
  }

  const handleAssign = (record: any) => {
    Modal.confirm({
      title: '分配工单',
      content: (
        <Select
          placeholder="请选择维修班组"
          style={{ width: '100%', marginTop: 10 }}
          onSelect={async (team) => {
            try {
              await api.maintenanceOrder.assign(record.id, team)
              message.success('分配成功')
              fetchData()
            } catch (e) {
              message.error('分配失败')
            }
          }}
        >
          <Option value="维修一组">维修一组</Option>
          <Option value="维修二组">维修二组</Option>
          <Option value="维修三组">维修三组</Option>
        </Select>
      ),
      icon: null
    })
  }

  const handleComplete = (record: any) => {
    setSelectedOrder(record)
    completeForm.resetFields()
    setIsCompleteOpen(true)
  }

  const handleCompleteSubmit = async (values: any) => {
    try {
      await api.maintenanceOrder.complete(selectedOrder.id, values)
      message.success('维保完成')
      setIsCompleteOpen(false)
      fetchData()
    } catch (e) {
      message.error('操作失败')
    }
  }

  const handleViewDetail = (record: any) => {
    setSelectedOrder(record)
    setIsDetailOpen(true)
  }

  const columns = [
    {
      title: '工单号',
      dataIndex: 'id',
      width: 80
    },
    {
      title: '设备',
      dataIndex: 'device',
      render: (device: any) => device?.name || '-'
    },
    {
      title: '工单类型',
      dataIndex: 'orderType',
      render: (type: string) => (
        <Tag color={type === '定期维保' ? 'blue' : 'orange'}>
          {type}
        </Tag>
      )
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      render: (priority: string) => {
        const colors: Record<string, string> = {
          '高': 'red',
          '中': 'orange',
          '低': 'green'
        }
        return <Tag color={colors[priority]}>{priority}</Tag>
      }
    },
    {
      title: '状态',
      dataIndex: 'status',
      render: (status: string) => {
        const colors: Record<string, string> = {
          '待分配': 'orange',
          '进行中': 'blue',
          '待确认': 'cyan',
          '已完成': 'green'
        }
        return <Tag color={colors[status]}>{status}</Tag>
      }
    },
    {
      title: '维修班组',
      dataIndex: 'assignTeam',
      render: (team: string) => team || '未分配'
    },
    {
      title: '开始时间',
      dataIndex: 'startTime',
      render: (t: string) => t ? dayjs(t).format('YYYY-MM-DD HH:mm') : '-'
    },
    {
      title: '结束时间',
      dataIndex: 'endTime',
      render: (t: string) => t ? dayjs(t).format('YYYY-MM-DD HH:mm') : '-'
    },
    {
      title: '费用',
      dataIndex: 'cost',
      render: (cost: number) => `¥${cost.toFixed(2)}`
    },
    {
      title: '操作',
      key: 'action',
      width: 250,
      render: (_: any, record: any) => (
        <Space>
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => handleViewDetail(record)}
          >
            详情
          </Button>
          {record.status === '待分配' && (
            <Button
              type="link"
              icon={<UserOutlined />}
              onClick={() => handleAssign(record)}
            >
              分配
            </Button>
          )}
          {record.status === '进行中' && (
            <Button
              type="link"
              icon={<CheckCircleOutlined />}
              onClick={() => handleComplete(record)}
            >
              完成
            </Button>
          )}
          {record.status === '待分配' && (
            <Button
              type="link"
              icon={<EditOutlined />}
              onClick={() => handleEdit(record)}
            >
              编辑
            </Button>
          )}
        </Space>
      )
    }
  ]

  const maintenanceTeams = ['维修一组', '维修二组', '维修三组']

  return (
    <div className="page-container">
      <Card>
        <div className="card-header">
          <h2>维保工单管理</h2>
          <Space>
            <Button
              type="primary"
              icon={<SyncOutlined />}
              loading={isGenerating}
              onClick={handleGenerate}
            >
              自动生成维保工单
            </Button>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={handleAdd}
            >
              手动创建工单
            </Button>
          </Space>
        </div>

        <Alert
          message="系统说明"
          description="系统将根据设备运行时长(超过维保周期)和累计使用次数(超过1000次)自动生成维保工单，也可手动创建故障维修工单"
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
        />

        <Table
          columns={columns}
          dataSource={orders}
          rowKey="id"
          bordered
        />
      </Card>

      <Modal
        title={editingOrder ? '编辑工单' : '创建工单'}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="deviceId"
                label="设备"
                rules={[{ required: true, message: '请选择设备' }]}
              >
                <Select placeholder="请选择设备">
                  {devices.map(device => (
                    <Option key={device.id} value={device.id}>{device.name}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="orderType"
                label="工单类型"
                rules={[{ required: true, message: '请选择工单类型' }]}
              >
                <Select placeholder="请选择工单类型">
                  <Option value="定期维保">定期维保</Option>
                  <Option value="故障维修">故障维修</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="priority"
            label="优先级"
            rules={[{ required: true, message: '请选择优先级' }]}
          >
            <Select placeholder="请选择优先级">
              <Option value="高">高</Option>
              <Option value="中">中</Option>
              <Option value="低">低</Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="notes"
            label="备注"
          >
            <TextArea rows={3} placeholder="请输入维保说明或故障描述" />
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">保存</Button>
              <Button onClick={() => setIsModalOpen(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="完成维保"
        open={isCompleteOpen}
        onCancel={() => setIsCompleteOpen(false)}
        footer={null}
        width={500}
      >
        <Form
          form={completeForm}
          layout="vertical"
          onFinish={handleCompleteSubmit}
        >
          <Form.Item
            name="cost"
            label="维修费用(元)"
            rules={[{ required: true, message: '请输入维修费用' }]}
          >
            <InputNumber style={{ width: '100%' }} min={0} step={0.01} />
          </Form.Item>
          <Form.Item
            name="notes"
            label="维保说明"
            rules={[{ required: true, message: '请输入维保说明' }]}
          >
            <TextArea rows={3} placeholder="请描述维保内容和结果" />
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">确认完成</Button>
              <Button onClick={() => setIsCompleteOpen(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="工单详情"
        placement="right"
        width={600}
        open={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
      >
        {selectedOrder && (
          <>
            <Descriptions title="工单信息" bordered column={2}>
              <Descriptions.Item label="工单号">{selectedOrder.id}</Descriptions.Item>
              <Descriptions.Item label="设备">{selectedOrder.device?.name}</Descriptions.Item>
              <Descriptions.Item label="工单类型">{selectedOrder.orderType}</Descriptions.Item>
              <Descriptions.Item label="优先级">{selectedOrder.priority}</Descriptions.Item>
              <Descriptions.Item label="状态">{selectedOrder.status}</Descriptions.Item>
              <Descriptions.Item label="维修班组">{selectedOrder.assignTeam || '-'}</Descriptions.Item>
              <Descriptions.Item label="开始时间">
                {selectedOrder.startTime ? dayjs(selectedOrder.startTime).format('YYYY-MM-DD HH:mm') : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="结束时间">
                {selectedOrder.endTime ? dayjs(selectedOrder.endTime).format('YYYY-MM-DD HH:mm') : '-'}
              </Descriptions.Item>
              <Descriptions.Item label="费用">¥{selectedOrder.cost.toFixed(2)}</Descriptions.Item>
              <Descriptions.Item label="创建时间">{dayjs(selectedOrder.createdAt).format('YYYY-MM-DD HH:mm')}</Descriptions.Item>
              <Descriptions.Item label="备注" span={2}>{selectedOrder.notes || '-'}</Descriptions.Item>
            </Descriptions>

            {selectedOrder.partsUsed && (
              <Card title="使用备件" style={{ marginTop: 20 }} size="small">
                <List
                  dataSource={JSON.parse(selectedOrder.partsUsed)}
                  renderItem={(item: any) => (
                    <List.Item>
                      {item.partName}: {item.quantity} {item.unit}
                    </List.Item>
                  )}
                />
              </Card>
            )}

            {selectedOrder.device && (
              <Card title="设备信息" style={{ marginTop: 20 }} size="small">
                <Descriptions bordered column={2} size="small">
                  <Descriptions.Item label="设备类型">{selectedOrder.device.deviceType}</Descriptions.Item>
                  <Descriptions.Item label="所属展池">{selectedOrder.device.pool?.name || '-'}</Descriptions.Item>
                  <Descriptions.Item label="累计运行">{selectedOrder.device.runHours.toFixed(1)} 小时</Descriptions.Item>
                  <Descriptions.Item label="累计使用">{selectedOrder.device.useCount} 次</Descriptions.Item>
                </Descriptions>
              </Card>
            )}
          </>
        )}
      </Drawer>
    </div>
  )
}

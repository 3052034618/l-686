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
  Popconfirm,
  message,
  Card,
  Row,
  Col,
  Descriptions,
  Drawer,
  InputNumber,
  Alert
} from 'antd'
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  ToolOutlined,
  WarningOutlined
} from '@ant-design/icons'
import { api } from '../store/appStore'
import dayjs from 'dayjs'

const { Option } = Select

export default function DeviceManagement() {
  const [devices, setDevices] = useState<any[]>([])
  const [pools, setPools] = useState<any[]>([])
  const [lowStockParts, setLowStockParts] = useState<any[]>([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [editingDevice, setEditingDevice] = useState<any>(null)
  const [selectedDevice, setSelectedDevice] = useState<any>(null)
  const [form] = Form.useForm()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [deviceList, poolList, parts] = await Promise.all([
        api.device.getAll(),
        api.pool.getAll(),
        api.device.getLowStockParts()
      ])
      setDevices(deviceList)
      setPools(poolList)
      setLowStockParts(parts)
    } catch (e) {
      message.error('获取数据失败')
    }
  }

  const handleAdd = () => {
    setEditingDevice(null)
    form.resetFields()
    setIsModalOpen(true)
  }

  const handleEdit = (record: any) => {
    setEditingDevice(record)
    form.setFieldsValue(record)
    setIsModalOpen(true)
  }

  const handleDelete = async (id: number) => {
    try {
      await api.device.update(id, { status: '已报废' })
      message.success('设备已报废')
      fetchData()
    } catch (e) {
      message.error('操作失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      if (editingDevice) {
        await api.device.update(editingDevice.id, values)
        message.success('更新成功')
      } else {
        await api.device.create({
          ...values,
          installDate: new Date(),
          runHours: 0,
          useCount: 0,
          status: '正常运行'
        })
        message.success('创建设备成功')
      }
      setIsModalOpen(false)
      fetchData()
    } catch (e) {
      message.error('保存失败')
    }
  }

  const handleViewDetail = async (record: any) => {
    setSelectedDevice(record)
    setIsDetailOpen(true)
  }

  const handleUpdateStock = async (partId: number, newStock: number) => {
    try {
      await api.device.updatePartStock(partId, newStock)
      message.success('库存更新成功')
      fetchData()
    } catch (e) {
      message.error('更新失败')
    }
  }

  const columns = [
    {
      title: '设备名称',
      dataIndex: 'name'
    },
    {
      title: '设备类型',
      dataIndex: 'deviceType',
      render: (type: string) => <Tag color="blue">{type}</Tag>
    },
    {
      title: '所属展池',
      dataIndex: 'pool',
      render: (pool: any) => pool?.name || '通用设备'
    },
    {
      title: '累计运行时长',
      dataIndex: 'runHours',
      render: (hours: number) => `${hours.toFixed(1)} 小时`
    },
    {
      title: '累计使用次数',
      dataIndex: 'useCount'
    },
    {
      title: '维保周期',
      dataIndex: 'maintainCycle',
      render: (hours: number) => `${hours} 小时`
    },
    {
      title: '上次维保',
      dataIndex: 'lastMaintainAt',
      render: (t: string) => t ? dayjs(t).format('YYYY-MM-DD') : '未维保'
    },
    {
      title: '状态',
      dataIndex: 'status',
      render: (status: string) => {
        const colors: Record<string, string> = {
          '正常运行': 'green',
          '待机': 'blue',
          '故障': 'red',
          '维修中': 'orange',
          '已报废': 'default'
        }
        return <Tag color={colors[status]}>{status}</Tag>
      }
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
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          {record.status !== '已报废' && (
            <Popconfirm
              title="确定要报废这个设备吗？"
              onConfirm={() => handleDelete(record.id)}
              okText="确定"
              cancelText="取消"
            >
              <Button type="link" danger icon={<ToolOutlined />}>
                报废
              </Button>
            </Popconfirm>
          )}
        </Space>
      )
    }
  ]

  return (
    <div className="page-container">
      {lowStockParts.length > 0 && (
        <Alert
          message={`库存预警 - 有 ${lowStockParts.length} 个备件库存低于安全库存`}
          type="warning"
          showIcon
          icon={<WarningOutlined />}
          style={{ marginBottom: 16 }}
        />
      )}

      <Card>
        <div className="card-header">
          <h2>设备管理</h2>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            添加设备
          </Button>
        </div>

        <Table
          columns={columns}
          dataSource={devices}
          rowKey="id"
          bordered
        />
      </Card>

      {lowStockParts.length > 0 && (
        <Card title="库存预警" style={{ marginTop: 16 }}>
          <Table
            dataSource={lowStockParts}
            rowKey="id"
            size="small"
            columns={[
              { title: '备件名称', dataIndex: 'name' },
              { title: '所属设备', dataIndex: 'device', render: (d: any) => d?.name },
              { title: '当前库存', dataIndex: 'stock', render: (s: number, r: any) => `${s} ${r.unit}` },
              { title: '安全库存', dataIndex: 'safetyStock', render: (s: number, r: any) => `${s} ${r.unit}` },
              {
                title: '更新库存',
                key: 'action',
                render: (_: any, record: any) => (
                  <InputNumber
                    min={0}
                    defaultValue={record.stock}
                    onBlur={(e) => handleUpdateStock(record.id, parseInt(e.target.value))}
                  />
                )
              }
            ]}
          />
        </Card>
      )}

      <Modal
        title={editingDevice ? '编辑设备' : '添加设备'}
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
                name="name"
                label="设备名称"
                rules={[{ required: true, message: '请输入设备名称' }]}
              >
                <Input placeholder="请输入设备名称" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="deviceType"
                label="设备类型"
                rules={[{ required: true, message: '请选择设备类型' }]}
              >
                <Select placeholder="请选择设备类型">
                  <Option value="循环过滤系统">循环过滤系统</Option>
                  <Option value="温控设备">温控设备</Option>
                  <Option value="投喂设备">投喂设备</Option>
                  <Option value="监测设备">监测设备</Option>
                  <Option value="清洁设备">清洁设备</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="poolId"
                label="所属展池"
              >
                <Select placeholder="请选择展池（可选）" allowClear>
                  {pools.map(pool => (
                    <Option key={pool.id} value={pool.id}>{pool.name}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="maintainCycle"
                label="维保周期(小时)"
                rules={[{ required: true, message: '请输入维保周期' }]}
              >
                <InputNumber style={{ width: '100%' }} min={1} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="status"
            label="状态"
            rules={[{ required: true, message: '请选择状态' }]}
          >
            <Select placeholder="请选择状态">
              <Option value="正常运行">正常运行</Option>
              <Option value="待机">待机</Option>
              <Option value="故障">故障</Option>
              <Option value="维修中">维修中</Option>
            </Select>
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">保存</Button>
              <Button onClick={() => setIsModalOpen(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="设备详情"
        placement="right"
        width={600}
        open={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
      >
        {selectedDevice && (
          <>
            <Descriptions title="基本信息" bordered column={2}>
              <Descriptions.Item label="设备名称">{selectedDevice.name}</Descriptions.Item>
              <Descriptions.Item label="设备类型">{selectedDevice.deviceType}</Descriptions.Item>
              <Descriptions.Item label="所属展池">{selectedDevice.pool?.name || '通用设备'}</Descriptions.Item>
              <Descriptions.Item label="状态">{selectedDevice.status}</Descriptions.Item>
              <Descriptions.Item label="安装日期">{dayjs(selectedDevice.installDate).format('YYYY-MM-DD')}</Descriptions.Item>
              <Descriptions.Item label="维保周期">{selectedDevice.maintainCycle} 小时</Descriptions.Item>
              <Descriptions.Item label="累计运行时长">{selectedDevice.runHours.toFixed(1)} 小时</Descriptions.Item>
              <Descriptions.Item label="累计使用次数">{selectedDevice.useCount} 次</Descriptions.Item>
              <Descriptions.Item label="上次维保">
                {selectedDevice.lastMaintainAt ? dayjs(selectedDevice.lastMaintainAt).format('YYYY-MM-DD') : '未维保'}
              </Descriptions.Item>
              <Descriptions.Item label="下次维保">
                {selectedDevice.nextMaintainAt ? dayjs(selectedDevice.nextMaintainAt).format('YYYY-MM-DD') : '未安排'}
              </Descriptions.Item>
            </Descriptions>

            {selectedDevice.parts && selectedDevice.parts.length > 0 && (
              <Card title="备件清单" style={{ marginTop: 20 }}>
                <Table
                  dataSource={selectedDevice.parts}
                  rowKey="id"
                  size="small"
                  columns={[
                    { title: '备件名称', dataIndex: 'name' },
                    { title: '备件编号', dataIndex: 'partNumber' },
                    { title: '当前库存', dataIndex: 'stock', render: (s: number, r: any) => `${s} ${r.unit}` },
                    { title: '安全库存', dataIndex: 'safetyStock', render: (s: number, r: any) => `${s} ${r.unit}` },
                    {
                      title: '状态',
                      dataIndex: 'stock',
                      render: (s: number, r: any) => (
                        <Tag color={s <= r.safetyStock ? 'red' : 'green'}>
                          {s <= r.safetyStock ? '库存不足' : '正常'}
                        </Tag>
                      )
                    }
                  ]}
                />
              </Card>
            )}
          </>
        )}
      </Drawer>
    </div>
  )
}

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
  InputNumber,
  Avatar
} from 'antd'
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  UserOutlined
} from '@ant-design/icons'
import { api } from '../store/appStore'

const { Option } = Select

export default function EmployeeManagement() {
  const [employees, setEmployees] = useState<any[]>([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingEmployee, setEditingEmployee] = useState<any>(null)
  const [form] = Form.useForm()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async (params?: any) => {
    try {
      const data = await api.employee.getAll(params)
      setEmployees(data)
    } catch (e) {
      message.error('获取数据失败')
    }
  }

  const handleAdd = () => {
    setEditingEmployee(null)
    form.resetFields()
    setIsModalOpen(true)
  }

  const handleEdit = (record: any) => {
    setEditingEmployee(record)
    form.setFieldsValue(record)
    setIsModalOpen(true)
  }

  const handleDelete = async (id: number) => {
    try {
      await api.employee.update(id, { status: '离职' })
      message.success('已标记为离职')
      fetchData()
    } catch (e) {
      message.error('操作失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      if (editingEmployee) {
        await api.employee.update(editingEmployee.id, values)
        message.success('更新成功')
      } else {
        await api.employee.create({
          ...values,
          status: '在职'
        })
        message.success('创建成功')
      }
      setIsModalOpen(false)
      fetchData()
    } catch (e) {
      message.error('保存失败')
    }
  }

  const columns = [
    {
      title: '工号',
      dataIndex: 'employeeNo'
    },
    {
      title: '姓名',
      dataIndex: 'name',
      render: (name: string) => (
        <Space>
          <Avatar icon={<UserOutlined />} />
          {name}
        </Space>
      )
    },
    {
      title: '职位',
      dataIndex: 'position',
      render: (position: string) => {
        const colors: Record<string, string> = {
          '馆长': 'purple',
          '饲养员': 'green',
          '讲解员': 'blue',
          '维修员': 'orange'
        }
        return <Tag color={colors[position]}>{position}</Tag>
      }
    },
    {
      title: '部门',
      dataIndex: 'department'
    },
    {
      title: '技能等级',
      dataIndex: 'skillLevel',
      render: (level: number) => (
        <Space>
          {Array.from({ length: level }).map((_, i) => (
            <span key={i} style={{ color: '#faad14' }}>★</span>
          ))}
          {Array.from({ length: 5 - level }).map((_, i) => (
            <span key={i} style={{ color: '#d9d9d9' }}>★</span>
          ))}
        </Space>
      )
    },
    {
      title: '每日最大工时',
      dataIndex: 'maxWorkHours',
      render: (hours: number) => `${hours} 小时`
    },
    {
      title: '联系电话',
      dataIndex: 'phone',
      render: (phone: string) => phone || '-'
    },
    {
      title: '状态',
      dataIndex: 'status',
      render: (status: string) => {
        const colors: Record<string, string> = {
          '在职': 'green',
          '休假': 'orange',
          '离职': 'default'
        }
        return <Tag color={colors[status]}>{status}</Tag>
      }
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      render: (_: any, record: any) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          {record.status === '在职' && (
            <Popconfirm
              title="确定要将此员工标记为离职吗？"
              onConfirm={() => handleDelete(record.id)}
              okText="确定"
              cancelText="取消"
            >
              <Button type="link" danger icon={<DeleteOutlined />}>
                离职
              </Button>
            </Popconfirm>
          )}
        </Space>
      )
    }
  ]

  return (
    <div className="page-container">
      <Card>
        <div className="card-header">
          <h2>员工管理</h2>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            添加员工
          </Button>
        </div>

        <Table
          columns={columns}
          dataSource={employees}
          rowKey="id"
          bordered
        />
      </Card>

      <Modal
        title={editingEmployee ? '编辑员工' : '添加员工'}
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
                name="employeeNo"
                label="工号"
                rules={[{ required: true, message: '请输入工号' }]}
              >
                <Input placeholder="如：EMP001" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="name"
                label="姓名"
                rules={[{ required: true, message: '请输入姓名' }]}
              >
                <Input placeholder="请输入姓名" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="position"
                label="职位"
                rules={[{ required: true, message: '请选择职位' }]}
              >
                <Select placeholder="请选择职位">
                  <Option value="馆长">馆长</Option>
                  <Option value="饲养员">饲养员</Option>
                  <Option value="讲解员">讲解员</Option>
                  <Option value="维修员">维修员</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="department"
                label="部门"
                rules={[{ required: true, message: '请输入部门' }]}
              >
                <Select placeholder="请选择部门">
                  <Option value="管理层">管理层</Option>
                  <Option value="饲养部">饲养部</Option>
                  <Option value="讲解部">讲解部</Option>
                  <Option value="工程部">工程部</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="skillLevel"
                label="技能等级"
                rules={[{ required: true, message: '请选择技能等级' }]}
              >
                <Select placeholder="请选择技能等级">
                  <Option value={1}>1级 - 初级</Option>
                  <Option value={2}>2级 - 中级</Option>
                  <Option value={3}>3级 - 高级</Option>
                  <Option value={4}>4级 - 资深</Option>
                  <Option value={5}>5级 - 专家</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="maxWorkHours"
                label="每日最大工时(小时)"
                rules={[{ required: true, message: '请输入每日最大工时' }]}
                initialValue={8}
              >
                <InputNumber style={{ width: '100%' }} min={1} max={16} />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="phone"
                label="联系电话"
              >
                <Input placeholder="请输入联系电话" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="email"
                label="邮箱"
              >
                <Input placeholder="请输入邮箱" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">保存</Button>
              <Button onClick={() => setIsModalOpen(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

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
  InputNumber
} from 'antd'
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined
} from '@ant-design/icons'
import { api } from '../store/appStore'
import dayjs from 'dayjs'

const { Option } = Select

export default function PoolManagement() {
  const [pools, setPools] = useState<any[]>([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingPool, setEditingPool] = useState<any>(null)
  const [form] = Form.useForm()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const data = await api.pool.getAll()
      setPools(data)
    } catch (e) {
      message.error('获取数据失败')
    }
  }

  const handleAdd = () => {
    setEditingPool(null)
    form.resetFields()
    setIsModalOpen(true)
  }

  const handleEdit = (record: any) => {
    setEditingPool(record)
    form.setFieldsValue(record)
    setIsModalOpen(true)
  }

  const handleDelete = async (id: number) => {
    try {
      await api.pool.delete(id)
      message.success('删除成功')
      fetchData()
    } catch (e) {
      message.error('删除失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      if (editingPool) {
        await api.pool.update(editingPool.id, values)
        message.success('更新成功')
      } else {
        await api.pool.create(values)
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
      title: '展池编号',
      dataIndex: 'poolNumber'
    },
    {
      title: '名称',
      dataIndex: 'name'
    },
    {
      title: '类型',
      dataIndex: 'poolType',
      render: (type: string) => {
        const colors: Record<string, string> = {
          '淡水': 'blue',
          '海水': 'cyan',
          '特殊展区': 'purple',
          '隔离区': 'red'
        }
        return <Tag color={colors[type]}>{type}</Tag>
      }
    },
    {
      title: '容量(m³)',
      dataIndex: 'capacity'
    },
    {
      title: '状态',
      dataIndex: 'status',
      render: (status: string) => {
        const colors: Record<string, string> = {
          '正常展示': 'green',
          '清洁中': 'yellow',
          '维修中': 'orange',
          '隔离区': 'red'
        }
        return <Tag color={colors[status]}>{status}</Tag>
      }
    },
    {
      title: '动物数量',
      dataIndex: 'animals',
      render: (animals: any[]) => animals?.length || 0
    },
    {
      title: '上次清洁时间',
      dataIndex: 'lastCleaned',
      render: (t: string) => t ? dayjs(t).format('YYYY-MM-DD HH:mm') : '-'
    },
    {
      title: '下次清洁时间',
      dataIndex: 'nextCleanTime',
      render: (t: string) => t ? dayjs(t).format('YYYY-MM-DD HH:mm') : '-'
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
          <Popconfirm
            title="确定要删除这个展池吗？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  return (
    <div className="page-container">
      <Card>
        <div className="card-header">
          <h2>展池管理</h2>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            添加展池
          </Button>
        </div>

        <Table
          columns={columns}
          dataSource={pools}
          rowKey="id"
          bordered
        />
      </Card>

      <Modal
        title={editingPool ? '编辑展池' : '添加展池'}
        open={isModalOpen}
        onCancel={() => setIsModalOpen(false)}
        footer={null}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="poolNumber"
                label="展池编号"
                rules={[{ required: true, message: '请输入展池编号' }]}
              >
                <Input placeholder="如：P001" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="name"
                label="展池名称"
                rules={[{ required: true, message: '请输入展池名称' }]}
              >
                <Input placeholder="请输入展池名称" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="poolType"
                label="展池类型"
                rules={[{ required: true, message: '请选择展池类型' }]}
              >
                <Select placeholder="请选择展池类型">
                  <Option value="淡水">淡水</Option>
                  <Option value="海水">海水</Option>
                  <Option value="特殊展区">特殊展区</Option>
                  <Option value="隔离区">隔离区</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="status"
                label="状态"
                rules={[{ required: true, message: '请选择状态' }]}
              >
                <Select placeholder="请选择状态">
                  <Option value="正常展示">正常展示</Option>
                  <Option value="清洁中">清洁中</Option>
                  <Option value="维修中">维修中</Option>
                  <Option value="隔离区">隔离区</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="capacity"
            label="容量(m³)"
            rules={[{ required: true, message: '请输入容量' }]}
          >
            <InputNumber style={{ width: '100%' }} min={1} />
          </Form.Item>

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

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
  Descriptions,
  Drawer,
  Row,
  Col,
  Divider
} from 'antd'
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  HeartOutlined as HealthOutlined
} from '@ant-design/icons'
import { api } from '../store/appStore'
import dayjs from 'dayjs'

const { Option } = Select
const { TextArea } = Input

export default function AnimalManagement() {
  const [animals, setAnimals] = useState<any[]>([])
  const [pools, setPools] = useState<any[]>([])
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [isHealthModalOpen, setIsHealthModalOpen] = useState(false)
  const [editingAnimal, setEditingAnimal] = useState<any>(null)
  const [selectedAnimal, setSelectedAnimal] = useState<any>(null)
  const [healthRecords, setHealthRecords] = useState<any[]>([])
  const [form] = Form.useForm()
  const [healthForm] = Form.useForm()

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    try {
      const [animalList, poolList] = await Promise.all([
        api.animal.getAll(),
        api.pool.getAll()
      ])
      setAnimals(animalList)
      setPools(poolList)
    } catch (e) {
      message.error('获取数据失败')
    }
  }

  const handleAdd = () => {
    setEditingAnimal(null)
    form.resetFields()
    setIsModalOpen(true)
  }

  const handleEdit = (record: any) => {
    setEditingAnimal(record)
    const habits = JSON.parse(record.feedingHabits)
    form.setFieldsValue({
      ...record,
      feedingTimes: habits.times,
      foodType: habits.food,
      amountPerMeal: habits.amountPerMeal
    })
    setIsModalOpen(true)
  }

  const handleDelete = async (id: number) => {
    try {
      await api.animal.delete(id)
      message.success('删除成功')
      fetchData()
    } catch (e) {
      message.error('删除失败')
    }
  }

  const handleSubmit = async (values: any) => {
    try {
      const feedingHabits = JSON.stringify({
        times: values.feedingTimes,
        food: values.foodType,
        amountPerMeal: values.amountPerMeal
      })

      const data = {
        name: values.name,
        species: values.species,
        dietType: values.dietType,
        healthStatus: values.healthStatus,
        exhibitPoolId: values.exhibitPoolId || null,
        feedingHabits,
        isPregnant: values.isPregnant
      }

      if (editingAnimal) {
        await api.animal.update(editingAnimal.id, data)
        message.success('更新成功')
      } else {
        await api.animal.create(data)
        message.success('创建成功')
      }

      setIsModalOpen(false)
      fetchData()
    } catch (e) {
      message.error('保存失败')
    }
  }

  const handleViewDetail = async (record: any) => {
    setSelectedAnimal(record)
    const records = await api.animal.getHealthRecords(record.id)
    setHealthRecords(records)
    setIsDetailOpen(true)
  }

  const handleAddHealthRecord = () => {
    healthForm.resetFields()
    setIsHealthModalOpen(true)
  }

  const handleHealthSubmit = async (values: any) => {
    try {
      await api.animal.addHealthRecord({
        animalId: selectedAnimal.id,
        checkDate: new Date(),
        ...values
      })
      message.success('健康记录添加成功')
      setIsHealthModalOpen(false)
      const records = await api.animal.getHealthRecords(selectedAnimal.id)
      setHealthRecords(records)
    } catch (e) {
      message.error('添加失败')
    }
  }

  const columns = [
    {
      title: '编号',
      dataIndex: 'id',
      width: 60
    },
    {
      title: '名称',
      dataIndex: 'name'
    },
    {
      title: '种类',
      dataIndex: 'species'
    },
    {
      title: '食性',
      dataIndex: 'dietType',
      render: (type: string) => (
        <Tag color="blue">{type}</Tag>
      )
    },
    {
      title: '健康状况',
      dataIndex: 'healthStatus',
      render: (status: string) => {
        const colors: Record<string, string> = {
          '健康': 'green',
          '亚健康': 'yellow',
          '患病': 'red',
          '孕期': 'purple'
        }
        return <Tag color={colors[status]}>{status}</Tag>
      }
    },
    {
      title: '所在展池',
      dataIndex: 'exhibitPool',
      render: (pool: any) => pool ? pool.name : '未分配'
    },
    {
      title: '孕期',
      dataIndex: 'isPregnant',
      render: (isPregnant: boolean) => (
        <Tag color={isPregnant ? 'purple' : 'default'}>
          {isPregnant ? '是' : '否'}
        </Tag>
      )
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      render: (t: string) => dayjs(t).format('YYYY-MM-DD')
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
          <Popconfirm
            title="确定要删除这只动物吗？"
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

  const healthColumns = [
    { title: '检查日期', dataIndex: 'checkDate', render: (t: string) => dayjs(t).format('YYYY-MM-DD') },
    { title: '体重(kg)', dataIndex: 'weight' },
    { title: '体长(m)', dataIndex: 'length' },
    { title: '体温(°C)', dataIndex: 'temperature' },
    { title: '症状', dataIndex: 'symptoms' },
    { title: '诊断', dataIndex: 'diagnosis' },
    { title: '治疗方案', dataIndex: 'treatment' },
    { title: '兽医', dataIndex: 'veterinarian' }
  ]

  return (
    <div className="page-container">
      <Card>
        <div className="card-header">
          <h2>动物档案管理</h2>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
            添加动物
          </Button>
        </div>

        <Table
          columns={columns}
          dataSource={animals}
          rowKey="id"
          bordered
        />
      </Card>

      <Modal
        title={editingAnimal ? '编辑动物档案' : '添加动物档案'}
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
                label="名称"
                rules={[{ required: true, message: '请输入名称' }]}
              >
                <Input placeholder="请输入动物名称" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="species"
                label="种类"
                rules={[{ required: true, message: '请输入种类' }]}
              >
                <Input placeholder="请输入种类" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="dietType"
                label="食性"
                rules={[{ required: true, message: '请选择食性' }]}
              >
                <Select placeholder="请选择食性">
                  <Option value="肉食性">肉食性</Option>
                  <Option value="草食性">草食性</Option>
                  <Option value="杂食性">杂食性</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="healthStatus"
                label="健康状况"
                rules={[{ required: true, message: '请选择健康状况' }]}
              >
                <Select placeholder="请选择健康状况">
                  <Option value="健康">健康</Option>
                  <Option value="亚健康">亚健康</Option>
                  <Option value="患病">患病</Option>
                  <Option value="孕期">孕期</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="exhibitPoolId"
                label="展池"
              >
                <Select placeholder="请选择展池">
                  {pools.map(pool => (
                    <Option key={pool.id} value={pool.id}>{pool.name}</Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="isPregnant"
                label="是否孕期"
                initialValue={false}
              >
                <Select>
                  <Option value={false}>否</Option>
                  <Option value={true}>是</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left">投喂习性</Divider>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="foodType"
                label="食物类型"
                rules={[{ required: true, message: '请输入食物类型' }]}
              >
                <Input placeholder="如：鲜鱼、饲料等" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="amountPerMeal"
                label="每餐投喂量(kg)"
                rules={[{ required: true, message: '请输入投喂量' }]}
              >
                <Input type="number" step="0.1" placeholder="请输入投喂量" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="feedingTimes"
            label="投喂时间"
            rules={[{ required: true, message: '请选择投喂时间' }]}
          >
            <Select mode="multiple" placeholder="选择每日投喂时间">
              <Option value="08:00">08:00</Option>
              <Option value="09:00">09:00</Option>
              <Option value="10:00">10:00</Option>
              <Option value="11:00">11:00</Option>
              <Option value="12:00">12:00</Option>
              <Option value="14:00">14:00</Option>
              <Option value="15:00">15:00</Option>
              <Option value="16:00">16:00</Option>
              <Option value="17:00">17:00</Option>
            </Select>
          </Form.Item>

          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                保存
              </Button>
              <Button onClick={() => setIsModalOpen(false)}>
                取消
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Drawer
        title="动物详情"
        placement="right"
        width={700}
        open={isDetailOpen}
        onClose={() => setIsDetailOpen(false)}
        extra={
          <Button type="primary" icon={<HealthOutlined />} onClick={handleAddHealthRecord}>
            添加健康记录
          </Button>
        }
      >
        {selectedAnimal && (
          <>
            <Descriptions title="基本信息" bordered column={2}>
              <Descriptions.Item label="名称">{selectedAnimal.name}</Descriptions.Item>
              <Descriptions.Item label="种类">{selectedAnimal.species}</Descriptions.Item>
              <Descriptions.Item label="食性">{selectedAnimal.dietType}</Descriptions.Item>
              <Descriptions.Item label="健康状况">{selectedAnimal.healthStatus}</Descriptions.Item>
              <Descriptions.Item label="所在展池">{selectedAnimal.exhibitPool?.name || '未分配'}</Descriptions.Item>
              <Descriptions.Item label="孕期">{selectedAnimal.isPregnant ? '是' : '否'}</Descriptions.Item>
            </Descriptions>

            <Card title="健康记录" style={{ marginTop: 20 }}>
              <Table
                columns={healthColumns}
                dataSource={healthRecords}
                rowKey="id"
                size="small"
              />
            </Card>
          </>
        )}
      </Drawer>

      <Modal
        title="添加健康记录"
        open={isHealthModalOpen}
        onCancel={() => setIsHealthModalOpen(false)}
        footer={null}
      >
        <Form
          form={healthForm}
          layout="vertical"
          onFinish={handleHealthSubmit}
        >
          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="weight" label="体重(kg)">
                <Input type="number" step="0.1" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="length" label="体长(m)">
                <Input type="number" step="0.1" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="temperature" label="体温(°C)">
                <Input type="number" step="0.1" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="symptoms" label="症状">
            <TextArea rows={2} />
          </Form.Item>
          <Form.Item name="diagnosis" label="诊断">
            <TextArea rows={2} />
          </Form.Item>
          <Form.Item name="treatment" label="治疗方案">
            <TextArea rows={2} />
          </Form.Item>
          <Form.Item
            name="veterinarian"
            label="兽医"
            rules={[{ required: true, message: '请输入兽医姓名' }]}
          >
            <Input />
          </Form.Item>
          <Form.Item name="notes" label="备注">
            <TextArea rows={2} />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">保存</Button>
              <Button onClick={() => setIsHealthModalOpen(false)}>取消</Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

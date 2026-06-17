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
  Row,
  Col,
  Statistic,
  Alert,
  Descriptions,
  Input
} from 'antd'
import {
  PlayCircleOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  BellOutlined
} from '@ant-design/icons'
import ReactECharts from 'echarts-for-react'
import { api } from '../store/appStore'
import dayjs from 'dayjs'

const { Option } = Select
const { TextArea } = Input

export default function WaterQualityMonitor() {
  const [records, setRecords] = useState<any[]>([])
  const [alerts, setAlerts] = useState<any[]>([])
  const [pools, setPools] = useState<any[]>([])
  const [selectedPool, setSelectedPool] = useState<number | null>(null)
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [selectedAlert, setSelectedAlert] = useState<any>(null)
  const [realtimeData, setRealtimeData] = useState<any[]>([])
  const [form] = Form.useForm()

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchRealtimeData, 5000)
    return () => clearInterval(interval)
  }, [selectedPool])

  const fetchData = async () => {
    try {
      const [poolList, alertList] = await Promise.all([
        api.pool.getAll(),
        api.waterQuality.getAlerts('unhandled')
      ])
      setPools(poolList)
      setAlerts(alertList)

      if (selectedPool) {
        const recordList = await api.waterQuality.getRecords(selectedPool, 100)
        setRecords(recordList)
      } else {
        const recordList = await api.waterQuality.getRecords(undefined, 100)
        setRecords(recordList)
      }
    } catch (e) {
      message.error('获取数据失败')
    }
  }

  const fetchRealtimeData = async () => {
    try {
      const data = await api.realtime.getWaterQualityAll()
      setRealtimeData(data)
    } catch (e) {
      console.error('获取实时数据失败:', e)
    }
  }

  const handleStartFiltration = async (poolId: number) => {
    try {
      await api.waterQuality.startFiltration(poolId)
      message.success('已启动循环过滤系统')
    } catch (e) {
      message.error('操作失败')
    }
  }

  const handleAcknowledge = async (record: any) => {
    try {
      await api.waterQuality.acknowledgeAlert(record.id, '张馆长')
      message.success('已确认')
      fetchData()
    } catch (e) {
      message.error('操作失败')
    }
  }

  const handleHandleAlert = (record: any) => {
    setSelectedAlert(record)
    form.resetFields()
    Modal.confirm({
      title: '处理警报',
      content: (
        <Form form={form} layout="vertical">
          <Form.Item
            name="note"
            label="处理说明"
            rules={[{ required: true, message: '请输入处理说明' }]}
          >
            <TextArea rows={4} placeholder="请描述处理措施" />
          </Form.Item>
        </Form>
      ),
      onOk: async () => {
        try {
          const values = await form.validateFields()
          await api.waterQuality.handleAlert(record.id, '张馆长', values.note)
          message.success('处理完成')
          fetchData()
        } catch (e) {
          message.error('操作失败')
        }
      }
    })
  }

  const getChartOption = () => {
    const poolRecords = selectedPool
      ? records
      : records

    const temperatureData = poolRecords.map((r: any) => r.temperature)
    const phData = poolRecords.map((r: any) => r.ph)
    const ammoniaData = poolRecords.map((r: any) => r.ammonia)
    const times = poolRecords.map((r: any) => dayjs(r.timestamp).format('HH:mm'))

    return {
      tooltip: { trigger: 'axis' },
      legend: { data: ['温度(°C)', 'pH值', '氨氮(mg/L)'] },
      xAxis: {
        type: 'category',
        data: times.reverse()
      },
      yAxis: [
        { type: 'value', name: '温度/pH', min: 0, max: 30 },
        { type: 'value', name: '氨氮', min: 0, max: 0.2 }
      ],
      series: [
        {
          name: '温度(°C)',
          type: 'line',
          smooth: true,
          data: temperatureData.reverse(),
          markLine: {
            silent: true,
            data: [
              { yAxis: 20, lineStyle: { color: '#faad14', type: 'dashed' } },
              { yAxis: 28, lineStyle: { color: '#faad14', type: 'dashed' } }
            ]
          }
        },
        {
          name: 'pH值',
          type: 'line',
          smooth: true,
          data: phData.reverse(),
          markLine: {
            silent: true,
            data: [
              { yAxis: 6.5, lineStyle: { color: '#faad14', type: 'dashed' } },
              { yAxis: 8.5, lineStyle: { color: '#faad14', type: 'dashed' } }
            ]
          }
        },
        {
          name: '氨氮(mg/L)',
          type: 'line',
          smooth: true,
          yAxisIndex: 1,
          data: ammoniaData.reverse(),
          itemStyle: { color: '#ff4d4f' },
          markLine: {
            silent: true,
            data: [
              { yAxis: 0.1, lineStyle: { color: '#ff4d4f', type: 'dashed' } }
            ]
          }
        }
      ]
    }
  }

  const alertColumns = [
    {
      title: '级别',
      dataIndex: 'level',
      render: (level: string) => {
        const colors: Record<string, string> = {
          '一级警报': 'yellow',
          '二级警报': 'orange',
          '三级警报': 'red'
        }
        return (
          <Tag icon={<WarningOutlined />} color={colors[level]}>
            {level}
          </Tag>
        )
      }
    },
    {
      title: '展池',
      dataIndex: 'record',
      render: (record: any) => record?.pool?.name || '-'
    },
    {
      title: '警报内容',
      dataIndex: 'message'
    },
    {
      title: '状态',
      dataIndex: 'handled',
      render: (handled: boolean) => (
        <Tag color={handled ? 'green' : 'red'}>
          {handled ? '已处理' : '未处理'}
        </Tag>
      )
    },
    {
      title: '报警时间',
      dataIndex: 'createdAt',
      render: (t: string) => dayjs(t).format('YYYY-MM-DD HH:mm:ss')
    },
    {
      title: '操作',
      key: 'action',
      width: 220,
      render: (_: any, record: any) => (
        <Space>
          {!record.acknowledged && (
            <Button
              type="link"
              icon={<BellOutlined />}
              onClick={() => handleAcknowledge(record)}
            >
              确认
            </Button>
          )}
          {!record.handled && (
            <>
              <Button
                type="link"
                icon={<PlayCircleOutlined />}
                onClick={() => handleStartFiltration(record.record?.poolId)}
              >
                启动过滤
              </Button>
              <Button
                type="link"
                icon={<CheckCircleOutlined />}
                onClick={() => handleHandleAlert(record)}
              >
                处理
              </Button>
            </>
          )}
        </Space>
      )
    }
  ]

  const abnormalCount = alerts.length
  const criticalCount = alerts.filter((a: any) => a.level === '三级警报').length

  return (
    <div className="page-container">
      {abnormalCount > 0 && (
        <Alert
          message={`水质警报 - 有 ${abnormalCount} 个未处理警报${criticalCount > 0 ? `，其中 ${criticalCount} 个三级警报` : ''}`}
          type={criticalCount > 0 ? 'error' : 'warning'}
          showIcon
          closable
          style={{ marginBottom: 16 }}
        />
      )}

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="正常展池"
              value={realtimeData.filter((d: any) => d.record?.isNormal).length}
              suffix={`/ ${realtimeData.length}`}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="异常展池"
              value={realtimeData.filter((d: any) => !d.record?.isNormal).length}
              suffix={`/ ${realtimeData.length}`}
              valueStyle={{ color: '#ff4d4f' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="未处理警报"
              value={abnormalCount}
              valueStyle={{ color: '#faad14' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="三级警报"
              value={criticalCount}
              valueStyle={{ color: '#ff4d4f' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col span={24}>
          <Card
            title="实时水质监测"
            extra={
              <Select
                placeholder="选择展池"
                style={{ width: 200 }}
                allowClear
                value={selectedPool}
                onChange={setSelectedPool}
              >
                {pools.map(pool => (
                  <Option key={pool.id} value={pool.id}>{pool.name}</Option>
                ))}
              </Select>
            }
          >
            <ReactECharts option={getChartOption()} style={{ height: 350 }} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col span={12}>
          <Card title="各展池实时状态">
            {realtimeData.map((item: any) => (
              <Card
                key={item.pool.id}
                size="small"
                style={{ marginBottom: 8, borderLeft: `4px solid ${item.record?.isNormal ? '#52c41a' : '#ff4d4f'}` }}
                extra={
                  !item.record?.isNormal && (
                    <Button
                      type="primary"
                      size="small"
                      danger
                      onClick={() => handleStartFiltration(item.pool.id)}
                    >
                      启动过滤
                    </Button>
                  )
                }
              >
                <Space wrap>
                  <strong>{item.pool.name}</strong>
                  <Tag color={item.record?.temperature < 20 || item.record?.temperature > 28 ? 'red' : 'green'}>
                    温度: {item.record?.temperature}°C
                  </Tag>
                  <Tag color={item.record?.ph < 6.5 || item.record?.ph > 8.5 ? 'red' : 'green'}>
                    pH: {item.record?.ph}
                  </Tag>
                  <Tag color={item.record?.ammonia > 0.1 ? 'red' : 'green'}>
                    氨氮: {item.record?.ammonia} mg/L
                  </Tag>
                  <Tag color={item.record?.isNormal ? 'green' : 'red'}>
                    {item.record?.isNormal ? '正常' : '异常'}
                  </Tag>
                </Space>
              </Card>
            ))}
          </Card>
        </Col>
        <Col span={12}>
          <Card title="警报列表">
            <Table
              columns={alertColumns}
              dataSource={alerts}
              rowKey="id"
              size="small"
              pagination={{ pageSize: 5 }}
            />
          </Card>
        </Col>
      </Row>
    </div>
  )
}

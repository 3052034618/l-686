import { Row, Col, Card, Statistic, Table, Tag, List, Alert, Space } from 'antd'
import {
  CiOutlined as FishOutlined,
  TeamOutlined,
  ToolOutlined,
  AlertOutlined,
  ArrowUpOutlined,
  ArrowDownOutlined
} from '@ant-design/icons'
import { useEffect, useState } from 'react'
import ReactECharts from 'echarts-for-react'
import { api } from '../store/appStore'
import dayjs from 'dayjs'

export default function Dashboard() {
  const [stats, setStats] = useState({
    totalAnimals: 0,
    healthRate: '0',
    totalVisitors: 0,
    deviceUtilization: '0',
    pendingAlerts: 0,
    pendingApprovals: 0
  })
  const [visitorData, setVisitorData] = useState<any[]>([])
  const [healthTrend, setHealthTrend] = useState<any[]>([])
  const [visitorDensity, setVisitorDensity] = useState<any[]>([])
  const [waterQuality, setWaterQuality] = useState<any[]>([])
  const [alerts, setAlerts] = useState<any[]>([])
  const [recentActivities, setRecentActivities] = useState<any[]>([])

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchRealtimeData, 5000)
    return () => clearInterval(interval)
  }, [])

  const fetchData = async () => {
    try {
      const [animals, healthStats, deviceStats, approvals, allAlerts] = await Promise.all([
        api.animal.getAll(),
        api.statistics.getHealthStats(dayjs().subtract(7, 'day').format('YYYY-MM-DD'), dayjs().format('YYYY-MM-DD')),
        api.statistics.getDeviceStats(dayjs().subtract(7, 'day').format('YYYY-MM-DD'), dayjs().format('YYYY-MM-DD')),
        api.approval.getPending(),
        api.waterQuality.getAlerts('unhandled')
      ])

      const healthyAnimals = animals.filter((a: any) => a.healthStatus === '健康').length

      setStats(prev => ({
        ...prev,
        totalAnimals: animals.length,
        healthRate: ((healthyAnimals / animals.length) * 100).toFixed(1),
        deviceUtilization: deviceStats.utilizationRate,
        pendingAlerts: allAlerts.length,
        pendingApprovals: approvals.length
      }))

      setAlerts(allAlerts.slice(0, 5))

      const visitorStats = await api.statistics.getVisitorStats(
        dayjs().subtract(7, 'day').format('YYYY-MM-DD'),
        dayjs().format('YYYY-MM-DD'),
        'day'
      )
      setVisitorData(visitorStats)

      fetchRealtimeData()
    } catch (e) {
      console.error('获取数据失败:', e)
    }
  }

  const fetchRealtimeData = async () => {
    try {
      const [density, quality] = await Promise.all([
        api.realtime.getVisitorDensity(),
        api.realtime.getWaterQualityAll()
      ])
      setVisitorDensity(density)
      setWaterQuality(quality)

      const totalVisitors = density.reduce((sum: number, d: any) => sum + d.visitorCount, 0)
      setStats(prev => ({ ...prev, totalVisitors }))
    } catch (e) {
      console.error('获取实时数据失败:', e)
    }
  }

  const visitorChartOption = {
    tooltip: { trigger: 'axis' },
    legend: { data: ['游客量', '平均密度'] },
    xAxis: {
      type: 'category',
      data: visitorData.map(d => d.key.slice(5))
    },
    yAxis: [
      { type: 'value', name: '游客量' },
      { type: 'value', name: '密度(人/㎡)' }
    ],
    series: [
      {
        name: '游客量',
        type: 'bar',
        data: visitorData.map(d => d.totalVisitors),
        itemStyle: { color: '#1890ff' }
      },
      {
        name: '平均密度',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        data: visitorData.map(d => d.avgDensity.toFixed(2)),
        itemStyle: { color: '#52c41a' }
      }
    ]
  }

  const densityHeatmapOption = {
    tooltip: {
      formatter: (params: any) => `${params.name}: ${params.value} 人/㎡`
    },
    visualMap: {
      min: 0,
      max: 2,
      calculable: true,
      orient: 'horizontal',
      left: 'center',
      bottom: '0%',
      inRange: {
        color: ['#52c41a', '#faad14', '#ff4d4f']
      }
    },
    series: [{
      type: 'bar',
      data: visitorDensity.map((d: any) => ({
        name: d.zone,
        value: d.density.toFixed(2)
      })),
      itemStyle: {
        color: (params: any) => {
          const v = params.value
          if (v < 0.5) return '#52c41a'
          if (v < 1.2) return '#faad14'
          return '#ff4d4f'
        }
      },
      label: {
        show: true,
        position: 'top',
        formatter: '{c} 人/㎡'
      }
    }]
  }

  const alertColumns = [
    { title: '级别', dataIndex: 'level', render: (level: string) => (
      <Tag color={level === '三级警报' ? 'red' : level === '二级警报' ? 'orange' : 'yellow'}>
        {level}
      </Tag>
    )},
    { title: '消息', dataIndex: 'message' },
    { title: '时间', dataIndex: 'createdAt', render: (t: string) => dayjs(t).format('HH:mm:ss') }
  ]

  return (
    <div className="page-container">
      <Row gutter={[16, 16]}>
        <Col span={6}>
          <div className="stat-card">
            <Statistic
              title="动物总数"
              value={stats.totalAnimals}
              prefix={<FishOutlined />}
              suffix="只"
            />
          </div>
        </Col>
        <Col span={6}>
          <div className="stat-card green">
            <Statistic
              title="健康达标率"
              value={stats.healthRate}
              suffix="%"
              prefix={<ArrowUpOutlined />}
            />
          </div>
        </Col>
        <Col span={6}>
          <div className="stat-card orange">
            <Statistic
              title="今日游客"
              value={stats.totalVisitors}
              suffix="人"
              prefix={<TeamOutlined />}
            />
          </div>
        </Col>
        <Col span={6}>
          <div className="stat-card blue">
            <Statistic
              title="设备利用率"
              value={stats.deviceUtilization}
              suffix="%"
              prefix={<ToolOutlined />}
            />
          </div>
        </Col>
      </Row>

      {alerts.length > 0 && (
        <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
          <Col span={24}>
            <Alert
              message={`有 ${alerts.length} 个未处理的水质警报`}
              type="warning"
              showIcon
              icon={<AlertOutlined />}
              closable
            />
          </Col>
        </Row>
      )}

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col span={16}>
          <Card title="近7天游客趋势">
            <ReactECharts option={visitorChartOption} style={{ height: 300 }} />
          </Card>
        </Col>
        <Col span={8}>
          <Card title="实时游客密度">
            <ReactECharts option={densityHeatmapOption} style={{ height: 300 }} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col span={12}>
          <Card title="水质实时监测">
            <List
              dataSource={waterQuality}
              renderItem={(item: any) => (
                <List.Item>
                  <List.Item.Meta
                    title={item.pool.name}
                    description={
                      <Space>
                        <Tag color={item.record.temperature < 20 || item.record.temperature > 28 ? 'red' : 'green'}>
                          温度: {item.record.temperature}°C
                        </Tag>
                        <Tag color={item.record.ph < 6.5 || item.record.ph > 8.5 ? 'red' : 'green'}>
                          pH: {item.record.ph}
                        </Tag>
                        <Tag color={item.record.ammonia > 0.1 ? 'red' : 'green'}>
                          氨氮: {item.record.ammonia} mg/L
                        </Tag>
                      </Space>
                    }
                  />
                  {!item.record.isNormal && (
                    <Tag color="red">异常</Tag>
                  )}
                </List.Item>
              )}
            />
          </Card>
        </Col>
        <Col span={12}>
          <Card title="最近警报">
            <Table
              columns={alertColumns}
              dataSource={alerts}
              rowKey="id"
              size="small"
              pagination={false}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col span={24}>
          <Card title="待审批事项">
            <Space>
              <Tag color="blue" style={{ padding: '8px 16px', fontSize: 14 }}>
                投喂计划审批: {stats.pendingApprovals} 条
              </Tag>
              <Tag color="orange" style={{ padding: '8px 16px', fontSize: 14 }}>
                展池分配审批: {stats.pendingApprovals} 条
              </Tag>
              <Tag color="green" style={{ padding: '8px 16px', fontSize: 14 }}>
                调班申请审批: {stats.pendingApprovals} 条
              </Tag>
            </Space>
          </Card>
        </Col>
      </Row>
    </div>
  )
}

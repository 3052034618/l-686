import { useState, useEffect } from 'react'
import {
  Card,
  Row,
  Col,
  Statistic,
  DatePicker,
  Select,
  Button,
  Space,
  Tabs,
  Table,
  Tag,
  Modal,
  message,
  List,
  Descriptions,
  Alert,
  Drawer,
  Divider,
  Tooltip
} from 'antd'
import {
  BarChartOutlined,
  DownloadOutlined,
  FileTextOutlined,
  HeatMapOutlined,
  EyeOutlined,
  InfoCircleOutlined
} from '@ant-design/icons'
import ReactECharts from 'echarts-for-react'
import { api } from '../store/appStore'
import dayjs from 'dayjs'

const { RangePicker, MonthPicker } = DatePicker
const { Option } = Select
const { TabPane } = Tabs

export default function StatisticsReport() {
  const [visitorStats, setVisitorStats] = useState<any[]>([])
  const [healthStats, setHealthStats] = useState<any>(null)
  const [deviceStats, setDeviceStats] = useState<any>(null)
  const [heatmapData, setHeatmapData] = useState<any>(null)
  const [reports, setReports] = useState<any[]>([])
  const [monthlyComparison, setMonthlyComparison] = useState<any[]>([])
  const [comparisonMonths, setComparisonMonths] = useState<number>(6)
  const [dateRange, setDateRange] = useState<any>([
    dayjs().subtract(30, 'day'),
    dayjs()
  ])
  const [heatmapDate, setHeatmapDate] = useState<any>(dayjs())
  const [activeTab, setActiveTab] = useState('overview')
  const [isGenerating, setIsGenerating] = useState(false)
  const [selectedReport, setSelectedReport] = useState<any>(null)
  const [isReportOpen, setIsReportOpen] = useState(false)

  useEffect(() => {
    fetchAllData()
    fetchMonthly()
  }, [dateRange, heatmapDate, comparisonMonths])

  const fetchAllData = async () => {
    try {
      const [visitors, health, device, heatmap, reportList] = await Promise.all([
        api.statistics.getVisitorStats(
          dateRange[0].format('YYYY-MM-DD'),
          dateRange[1].format('YYYY-MM-DD'),
          'day'
        ),
        api.statistics.getHealthStats(
          dateRange[0].format('YYYY-MM-DD'),
          dateRange[1].format('YYYY-MM-DD')
        ),
        api.statistics.getDeviceStats(
          dateRange[0].format('YYYY-MM-DD'),
          dateRange[1].format('YYYY-MM-DD')
        ),
        api.statistics.getHeatmapData(heatmapDate.format('YYYY-MM-DD')),
        api.statistics.getReports()
      ])

      setVisitorStats(visitors)
      setHealthStats(health)
      setDeviceStats(device)
      setHeatmapData(heatmap)
      setReports(reportList)
    } catch (e) {
      message.error('获取统计数据失败')
    }
  }

  const fetchMonthly = async () => {
    try {
      const data = await api.statistics.getMonthlyComparison(comparisonMonths)
      setMonthlyComparison(data)
    } catch (e) {
      console.error(e)
    }
  }

  const handleGenerateReport = async () => {
    try {
      setIsGenerating(true)
      const year = heatmapDate.year()
      const month = heatmapDate.month() + 1
      await api.statistics.generateMonthlyReport(year, month)
      message.success('月度报告生成成功')
      fetchAllData()
    } catch (e) {
      message.error('生成失败')
    } finally {
      setIsGenerating(false)
    }
  }

  const handleExportPDF = async (reportId: number) => {
    try {
      const filePath = await api.statistics.exportPDF(reportId)
      message.success(`PDF已导出至: ${filePath}`)
    } catch (e) {
      message.error('导出失败')
    }
  }

  const handleViewReport = (report: any) => {
    setSelectedReport(report)
    setIsReportOpen(true)
  }

  const visitorTrendOption = {
    tooltip: { trigger: 'axis' },
    legend: { data: ['游客量', '平均密度'] },
    xAxis: {
      type: 'category',
      data: visitorStats.map(d => d.key.slice(5))
    },
    yAxis: [
      { type: 'value', name: '游客量' },
      { type: 'value', name: '密度(人/㎡)' }
    ],
    series: [
      {
        name: '游客量',
        type: 'bar',
        data: visitorStats.map(d => d.totalVisitors),
        itemStyle: { color: '#1890ff' }
      },
      {
        name: '平均密度',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        data: visitorStats.map(d => d.avgDensity.toFixed(2)),
        itemStyle: { color: '#52c41a' }
      }
    ]
  }

  const healthPieOption = {
    tooltip: { trigger: 'item' },
    legend: { bottom: '0' },
    series: [{
      type: 'pie',
      radius: ['40%', '70%'],
      data: healthStats ? Object.entries(healthStats.statusBreakdown).map(([name, value]) => ({
        name,
        value,
        itemStyle: {
          color: name === '健康' ? '#52c41a' : name === '亚健康' ? '#faad14' : '#ff4d4f'
        }
      })) : [],
      label: {
        formatter: '{b}: {c}只 ({d}%)'
      }
    }]
  }

  const devicePieOption = {
    tooltip: { trigger: 'item' },
    legend: { bottom: '0' },
    series: [{
      type: 'pie',
      radius: ['40%', '70%'],
      data: deviceStats ? Object.entries(deviceStats.statusBreakdown).map(([name, value]) => ({
        name,
        value,
        itemStyle: {
          color: name === '正常运行' ? '#52c41a' : name === '待机' ? '#1890ff' : '#ff4d4f'
        }
      })) : [],
      label: {
        formatter: '{b}: {c}台 ({d}%)'
      }
    }]
  }

  const monthlyVisitorOption = {
    tooltip: { trigger: 'axis' },
    legend: { data: ['月游客量', '日均游客(右轴)'] },
    xAxis: {
      type: 'category',
      data: monthlyComparison.map(d => d.monthLabel)
    },
    yAxis: [
      { type: 'value', name: '游客量(人次)' },
      { type: 'value', name: '日均游客' }
    ],
    grid: { bottom: 60, top: 50, left: 60, right: 60 },
    series: [
      {
        name: '月游客量',
        type: 'bar',
        data: monthlyComparison.map(d => d.totalVisitors),
        itemStyle: { color: '#1890ff' },
        label: { show: true, position: 'top', formatter: '{c}' }
      },
      {
        name: '日均游客(右轴)',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        data: monthlyComparison.map(d => d.avgDailyVisitors),
        itemStyle: { color: '#fa8c16' },
        lineStyle: { width: 3 }
      }
    ]
  }

  const monthlyDeviceOption = {
    tooltip: { trigger: 'axis' },
    legend: { data: ['设备利用率(%)', '运行中设备数', '设备总数'] },
    xAxis: {
      type: 'category',
      data: monthlyComparison.map(d => d.monthLabel)
    },
    yAxis: [
      { type: 'value', name: '利用率(%)', min: 0, max: 100 },
      { type: 'value', name: '设备数(台)' }
    ],
    grid: { bottom: 60, top: 50, left: 60, right: 60 },
    series: [
      {
        name: '设备利用率(%)',
        type: 'line',
        smooth: true,
        areaStyle: { opacity: 0.3 },
        data: monthlyComparison.map(d => d.deviceUtilization),
        itemStyle: { color: '#52c41a' },
        lineStyle: { width: 3 },
        label: { show: true, formatter: '{c}%' }
      },
      {
        name: '运行中设备数',
        type: 'bar',
        yAxisIndex: 1,
        data: monthlyComparison.map(d => d.runningDevices),
        itemStyle: { color: '#722ed1' }
      },
      {
        name: '设备总数',
        type: 'bar',
        yAxisIndex: 1,
        data: monthlyComparison.map(d => d.totalDevices),
        itemStyle: { color: '#8c8c8c' }
      }
    ]
  }

  const monthlyAlertOption = {
    tooltip: { trigger: 'axis' },
    legend: { data: ['水质异常总次数', '一级警报(严重)'] },
    xAxis: {
      type: 'category',
      data: monthlyComparison.map(d => d.monthLabel)
    },
    yAxis: { type: 'value', name: '次数' },
    grid: { bottom: 60, top: 50, left: 60, right: 40 },
    series: [
      {
        name: '水质异常总次数',
        type: 'bar',
        stack: 'total',
        data: monthlyComparison.map(d => d.waterAlertCount - d.criticalAlertCount),
        itemStyle: { color: '#faad14' },
        label: { show: true, formatter: (p: any) => p.data === 0 ? '' : p.data }
      },
      {
        name: '一级警报(严重)',
        type: 'bar',
        stack: 'total',
        data: monthlyComparison.map(d => d.criticalAlertCount),
        itemStyle: { color: '#ff4d4f' },
        label: { show: true, formatter: (p: any) => p.data === 0 ? '' : p.data, position: 'inside' }
      }
    ]
  }

  const monthlyComparisonColumns = [
    { title: '月份', dataIndex: 'month', width: 100 },
    { title: '月游客量', dataIndex: 'totalVisitors', render: (v: number) => `${v.toLocaleString()} 人次` },
    { title: '日均游客', dataIndex: 'avgDailyVisitors', render: (v: number) => `${v.toLocaleString()} 人` },
    { title: '设备利用率', dataIndex: 'deviceUtilization', render: (v: number) => (
      <Tag color={v >= 80 ? 'green' : v >= 60 ? 'blue' : 'orange'}>{v}%</Tag>
    )},
    { title: '水质异常', key: 'alert', render: (_: any, r: any) => (
      <Space>
        <span>总{r.waterAlertCount}次</span>
        {r.criticalAlertCount > 0 && <Tag color="red">一级{r.criticalAlertCount}次</Tag>}
      </Space>
    )}
  ]

  const visitorHeatmapOption = {
    tooltip: {
      position: 'top',
      formatter: (params: any) => `${params.marker} ${params.name} ${params.value[1]}:00 - ${params.value[2].toFixed(2)} 人/㎡`
    },
    grid: {
      height: '50%',
      top: '10%'
    },
    xAxis: {
      type: 'category',
      data: heatmapData?.zones || [],
      splitArea: { show: true }
    },
    yAxis: {
      type: 'category',
      data: heatmapData?.hours || [],
      splitArea: { show: true }
    },
    visualMap: {
      min: 0,
      max: 2,
      calculable: true,
      orient: 'horizontal',
      left: 'center',
      bottom: '5%',
      inRange: {
        color: ['#52c41a', '#73d13d', '#a0d911', '#faad14', '#fa8c16', '#ff4d4f']
      }
    },
    series: [{
      name: '游客密度',
      type: 'heatmap',
      data: heatmapData ? heatmapData.visitorHeatmap.flatMap((row: number[], y: number) =>
        row.map((value: number, x: number) => [x, y, value])
      ) : [],
      label: {
        show: true,
        formatter: (params: any) => params.value[2].toFixed(1)
      },
      emphasis: {
        itemStyle: {
          shadowBlur: 10,
          shadowColor: 'rgba(0, 0, 0, 0.5)'
        }
      }
    }]
  }

  const waterHeatmapOption = {
    tooltip: {
      position: 'top',
      formatter: (params: any) => `${params.marker} ${params.name} ${params.value[1]}:00 - ${params.value[2].toFixed(1)}°C`
    },
    grid: {
      height: '50%',
      top: '10%'
    },
    xAxis: {
      type: 'category',
      data: heatmapData?.zones || [],
      splitArea: { show: true }
    },
    yAxis: {
      type: 'category',
      data: heatmapData?.hours || [],
      splitArea: { show: true }
    },
    visualMap: {
      min: 18,
      max: 30,
      calculable: true,
      orient: 'horizontal',
      left: 'center',
      bottom: '5%',
      inRange: {
        color: ['#1890ff', '#13c2c2', '#52c41a', '#faad14', '#fa8c16', '#ff4d4f']
      }
    },
    series: [{
      name: '水温',
      type: 'heatmap',
      data: heatmapData ? heatmapData.waterHeatmap.flatMap((row: number[], y: number) =>
        row.map((value: number, x: number) => [x, y, value])
      ) : [],
      label: {
        show: true,
        formatter: (params: any) => params.value[2].toFixed(1)
      },
      emphasis: {
        itemStyle: {
          shadowBlur: 10,
          shadowColor: 'rgba(0, 0, 0, 0.5)'
        }
      }
    }]
  }

  const zones = [
    { id: 'P001', name: '热带鱼展区', x: 50, y: 150, width: 150, height: 100, color: '#1890ff' },
    { id: 'P002', name: '鲨鱼池', x: 220, y: 50, width: 180, height: 150, color: '#722ed1' },
    { id: 'P003', name: '企鹅馆', x: 420, y: 50, width: 150, height: 120, color: '#13c2c2' },
    { id: 'P004', name: '海豚表演池', x: 220, y: 220, width: 200, height: 150, color: '#52c41a' },
    { id: 'P005', name: '水母宫', x: 440, y: 190, width: 130, height: 100, color: '#eb2f96' },
    { id: 'ISO001', name: '隔离区A', x: 50, y: 270, width: 140, height: 80, color: '#faad14' },
    { id: 'ISO002', name: '隔离区B', x: 50, y: 370, width: 140, height: 80, color: '#fa8c16' },
  ]

  const visitorColumns = [
    { title: '日期', dataIndex: 'key' },
    { title: '总游客量', dataIndex: 'totalVisitors' },
    { title: '平均密度(人/㎡)', dataIndex: 'avgDensity', render: (v: number) => v.toFixed(2) },
    {
      title: '客流高峰',
      dataIndex: 'peakHour',
      render: (hour: number) => (
        <Tag color="orange">{hour}:00 - {hour + 1}:00</Tag>
      )
    }
  ]

  const reportColumns = [
    { title: '报告ID', dataIndex: 'id' },
    { title: '月份', dataIndex: 'month', render: (m: number, r: any) => `${r.year}年${m}月` },
    { title: '生成时间', dataIndex: 'createdAt', render: (t: string) => dayjs(t).format('YYYY-MM-DD HH:mm') },
    { title: '生成人', dataIndex: 'generatedBy' },
    { title: 'PDF文件', dataIndex: 'filePath', render: (p: string) => p ? <Tag color="green">已生成</Tag> : <Tag color="orange">未生成</Tag> },
    {
      title: '操作',
      key: 'action',
      render: (_: any, record: any) => (
        <Space>
          <Button
            type="link"
            icon={<EyeOutlined />}
            onClick={() => handleViewReport(record)}
          >
            查看
          </Button>
          <Button
            type="link"
            icon={<DownloadOutlined />}
            onClick={() => handleExportPDF(record.id)}
          >
            导出PDF
          </Button>
        </Space>
      )
    }
  ]

  return (
    <div className="page-container">
      <Card>
        <div className="card-header">
          <h2>统计报告中心</h2>
          <Space>
            <RangePicker
              value={dateRange}
              onChange={(dates) => dates && setDateRange(dates)}
            />
            <Button
              type="primary"
              icon={<BarChartOutlined />}
              onClick={fetchAllData}
            >
              查询统计
            </Button>
            <Button
              type="primary"
              icon={<FileTextOutlined />}
              loading={isGenerating}
              onClick={handleGenerateReport}
            >
              生成月度报告
            </Button>
          </Space>
        </div>

        <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
          <Col span={6}>
            <div className="stat-card">
              <Statistic
                title="时间段总游客"
                value={visitorStats.reduce((sum, s) => sum + s.totalVisitors, 0)}
                suffix="人次"
              />
            </div>
          </Col>
          <Col span={6}>
            <div className="stat-card green">
              <Statistic
                title="日均游客"
                value={visitorStats.length > 0
                  ? Math.round(visitorStats.reduce((sum, s) => sum + s.totalVisitors, 0) / visitorStats.length)
                  : 0
                }
                suffix="人次"
              />
            </div>
          </Col>
          <Col span={6}>
            <div className="stat-card orange">
              <Statistic
                title="动物健康达标率"
                value={healthStats?.healthRate || '0'}
                suffix="%"
              />
            </div>
          </Col>
          <Col span={6}>
            <div className="stat-card blue">
              <Statistic
                title="设备利用率"
                value={deviceStats?.utilizationRate || '0'}
                suffix="%"
              />
            </div>
          </Col>
        </Row>

        <Tabs activeKey={activeTab} onChange={setActiveTab}>
          <TabPane tab="综合概览" key="overview" />
          <TabPane tab="游客分析" key="visitor" />
          <TabPane tab="热力分布" key="heatmap" />
          <TabPane tab="场馆布局" key="layout" />
          <TabPane tab="月度对比" key="monthly" />
          <TabPane tab="报告管理" key="reports" />
        </Tabs>

        {activeTab === 'overview' && (
          <>
            <Row gutter={[16, 16]}>
              <Col span={16}>
                <Card title="游客量趋势">
                  <ReactECharts option={visitorTrendOption} style={{ height: 350 }} />
                </Card>
              </Col>
              <Col span={8}>
                <Row gutter={[16, 16]}>
                  <Col span={24}>
                    <Card title="动物健康分布">
                      <ReactECharts option={healthPieOption} style={{ height: 180 }} />
                    </Card>
                  </Col>
                  <Col span={24}>
                    <Card title="设备状态分布">
                      <ReactECharts option={devicePieOption} style={{ height: 180 }} />
                    </Card>
                  </Col>
                </Row>
              </Col>
            </Row>

            {deviceStats?.lowStockParts?.length > 0 && (
              <Alert
                message={`库存预警 - ${deviceStats.lowStockParts.length} 个备件库存不足`}
                type="warning"
                showIcon
                style={{ marginTop: 16 }}
              />
            )}
          </>
        )}

        {activeTab === 'visitor' && (
          <Card>
            <Table
              columns={visitorColumns}
              dataSource={visitorStats}
              rowKey="key"
              bordered
            />
          </Card>
        )}

        {activeTab === 'heatmap' && (
          <Row gutter={[16, 16]}>
            <Col span={12}>
              <Card
                title={
                  <Space>
                    <HeatMapOutlined />
                    游客密度热力图
                    <MonthPicker
                      value={heatmapDate}
                      onChange={(date) => date && setHeatmapDate(date)}
                    />
                  </Space>
                }
              >
                <ReactECharts option={visitorHeatmapOption} style={{ height: 500 }} />
              </Card>
            </Col>
            <Col span={12}>
              <Card
                title={
                  <Space>
                    <HeatMapOutlined />
                    水温热力图
                  </Space>
                }
              >
                <ReactECharts option={waterHeatmapOption} style={{ height: 500 }} />
              </Card>
            </Col>
          </Row>
        )}

        {activeTab === 'layout' && (
          <Card
            title={
              <Space>
                <span>场馆布局图 - 展区密度与水温</span>
                <Divider type="vertical" />
                <MonthPicker
                  value={heatmapDate}
                  onChange={(date) => date && setHeatmapDate(date)}
                  allowClear={false}
                  format="YYYY年MM月"
                />
                <Tag color="blue">
                  数据日：{heatmapDate.format('YYYY-MM-DD dddd')}
                </Tag>
              </Space>
            }
            extra={
              <Tooltip title="切换月份或日期后，场馆布局中的密度、水温将按该时间范围自动刷新">
                <span style={{ color: '#888', fontSize: 12 }}>
                  <InfoCircleOutlined /> 图例：密度低 绿 / 中 橙 / 高 红 · 水温 蓝色正常，红色异常
                </span>
              </Tooltip>
            }
          >
            <svg width="650" height="480" style={{ display: 'block', margin: '0 auto' }}>
              {zones.map(zone => (
                <g key={zone.id}>
                  <rect
                    x={zone.x}
                    y={zone.y}
                    width={zone.width}
                    height={zone.height}
                    fill={zone.color}
                    fillOpacity="0.3"
                    stroke={zone.color}
                    strokeWidth="2"
                    rx="8"
                    style={{ cursor: 'pointer' }}
                  />
                  <text
                    x={zone.x + zone.width / 2}
                    y={zone.y + zone.height / 2}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize="14"
                    fontWeight="bold"
                    fill="#333"
                  >
                    {zone.name}
                  </text>
                  {heatmapData && (() => {
                    const zoneIndex = heatmapData.zones.indexOf(zone.name)
                    if (zoneIndex >= 0 && zoneIndex < 5) {
                      const currentHour = new Date().getHours()
                      const density = heatmapData.visitorHeatmap[currentHour]?.[zoneIndex] || 0
                      const temp = heatmapData.waterHeatmap[currentHour]?.[zoneIndex] || 24
                      return (
                        <>
                          <text
                            x={zone.x + zone.width / 2}
                            y={zone.y + zone.height / 2 + 20}
                            textAnchor="middle"
                            fontSize="12"
                            fill={density > 1 ? '#ff4d4f' : density > 0.5 ? '#faad14' : '#52c41a'}
                          >
                            密度: {density.toFixed(2)} 人/㎡
                          </text>
                          <text
                            x={zone.x + zone.width / 2}
                            y={zone.y + zone.height / 2 + 38}
                            textAnchor="middle"
                            fontSize="12"
                            fill={temp > 28 || temp < 20 ? '#ff4d4f' : '#1890ff'}
                          >
                            水温: {temp.toFixed(1)}°C
                          </text>
                        </>
                      )
                    }
                    return null
                  })()}
                </g>
              ))}

              <g transform="translate(60, 430)">
                <rect width="20" height="15" fill="#52c41a" fillOpacity="0.3" />
                <text x="30" y="12" fontSize="12">密度低</text>
                <rect x="80" width="20" height="15" fill="#faad14" fillOpacity="0.3" />
                <text x="110" y="12" fontSize="12">密度中</text>
                <rect x="170" width="20" height="15" fill="#ff4d4f" fillOpacity="0.3" />
                <text x="200" y="12" fontSize="12">密度高</text>
              </g>
            </svg>
          </Card>
        )}

        {activeTab === 'monthly' && (
          <>
            <Card
              title={
                <Space>
                  <BarChartOutlined />
                  <span>月度趋势对比视图</span>
                  <Divider type="vertical" />
                  <span>对比周期：最近</span>
                  <Select
                    value={comparisonMonths}
                    onChange={(v) => setComparisonMonths(v)}
                    style={{ width: 110 }}
                  >
                    <Option value={3}>3 个月</Option>
                    <Option value={6}>6 个月</Option>
                    <Option value={12}>12 个月</Option>
                  </Select>
                </Space>
              }
              size="small"
              style={{ marginBottom: 16 }}
            >
              <Row gutter={[16, 16]}>
                <Col span={8}>
                  <div className="stat-card">
                    <Statistic
                      title="对比周期总游客"
                      value={monthlyComparison.reduce((s, m) => s + m.totalVisitors, 0).toLocaleString()}
                      suffix="人次"
                    />
                  </div>
                </Col>
                <Col span={8}>
                  <div className="stat-card orange">
                    <Statistic
                      title="平均设备利用率"
                      value={monthlyComparison.length > 0
                        ? (monthlyComparison.reduce((s, m) => s + m.deviceUtilization, 0) / monthlyComparison.length).toFixed(1)
                        : 0
                      }
                      suffix="%"
                    />
                  </div>
                </Col>
                <Col span={8}>
                  <div className="stat-card blue">
                    <Statistic
                      title="累计水质异常"
                      value={monthlyComparison.reduce((s, m) => s + m.waterAlertCount, 0)}
                      suffix="次"
                    />
                  </div>
                </Col>
              </Row>
            </Card>

            <Row gutter={[16, 16]}>
              <Col span={24}>
                <Card title="📊 游客量月度趋势（总量 + 日均）" extra={<Tag color="blue">{monthlyComparison.length} 个月</Tag>}>
                  <ReactECharts option={monthlyVisitorOption} style={{ height: 340 }} notMerge lazyUpdate />
                </Card>
              </Col>
              <Col span={12}>
                <Card title="⚙️ 设备利用率月度趋势">
                  <ReactECharts option={monthlyDeviceOption} style={{ height: 340 }} notMerge lazyUpdate />
                </Card>
              </Col>
              <Col span={12}>
                <Card title="⚠️ 水质异常次数月度趋势" extra={<Tag color="red">一级警报单独高亮</Tag>}>
                  <ReactECharts option={monthlyAlertOption} style={{ height: 340 }} notMerge lazyUpdate />
                </Card>
              </Col>
              <Col span={24}>
                <Card title="📋 月度对比明细表">
                  <Table
                    columns={monthlyComparisonColumns}
                    dataSource={monthlyComparison}
                    rowKey="month"
                    bordered
                    pagination={false}
                    size="middle"
                  />
                </Card>
              </Col>
            </Row>
          </>
        )}

        {activeTab === 'reports' && (
          <Card>
            <Table
              columns={reportColumns}
              dataSource={reports}
              rowKey="id"
              bordered
            />
          </Card>
        )}
      </Card>

      <Drawer
        title="月度报告详情"
        placement="right"
        width={700}
        open={isReportOpen}
        onClose={() => setIsReportOpen(false)}
        extra={
          <Button
            type="primary"
            icon={<DownloadOutlined />}
            onClick={() => handleExportPDF(selectedReport.id)}
          >
            导出PDF
          </Button>
        }
      >
        {selectedReport && (() => {
          const data = JSON.parse(selectedReport.content)
          return (
            <>
              <Descriptions title="报告摘要" bordered column={2}>
                <Descriptions.Item label="报告月份">{data.year}年{data.month}月</Descriptions.Item>
                <Descriptions.Item label="生成时间">{dayjs(data.generatedAt).format('YYYY-MM-DD HH:mm')}</Descriptions.Item>
                <Descriptions.Item label="总游客量">{data.summary.totalVisitors} 人次</Descriptions.Item>
                <Descriptions.Item label="日均游客">{data.summary.avgDailyVisitors} 人次</Descriptions.Item>
                <Descriptions.Item label="动物健康达标率">{data.summary.animalHealthRate}%</Descriptions.Item>
                <Descriptions.Item label="设备利用率">{data.summary.deviceUtilizationRate}%</Descriptions.Item>
                <Descriptions.Item label="维保次数">{data.summary.maintenanceCount} 次</Descriptions.Item>
              </Descriptions>

              <Card title="每日游客统计" style={{ marginTop: 20 }} size="small">
                <List
                  dataSource={data.visitorStats.slice(0, 10)}
                  renderItem={(item: any) => (
                    <List.Item>
                      <Space>
                        <Tag color="blue">{item.key}</Tag>
                        <span>游客: {item.totalVisitors} 人次</span>
                        <span>密度: {item.avgDensity.toFixed(2)} 人/㎡</span>
                      </Space>
                    </List.Item>
                  )}
                />
              </Card>

              <Card title="动物健康状况" style={{ marginTop: 20 }} size="small">
                <List
                  dataSource={Object.entries(data.healthStats.statusBreakdown)}
                  renderItem={([status, count]: [string, any]) => (
                    <List.Item>
                      <Tag color={status === '健康' ? 'green' : status === '亚健康' ? 'yellow' : 'red'}>
                        {status}
                      </Tag>
                      <span>{count} 只</span>
                    </List.Item>
                  )}
                />
              </Card>

              <Card title="设备运行状况" style={{ marginTop: 20 }} size="small">
                <Descriptions bordered column={2} size="small">
                  <Descriptions.Item label="设备总数">{data.deviceStats.totalDevices} 台</Descriptions.Item>
                  <Descriptions.Item label="运行中">{data.deviceStats.runningDevices} 台</Descriptions.Item>
                  <Descriptions.Item label="累计运行">{data.deviceStats.totalRunHours} 小时</Descriptions.Item>
                  <Descriptions.Item label="累计使用">{data.deviceStats.totalUseCount} 次</Descriptions.Item>
                </Descriptions>
              </Card>
            </>
          )
        })()}
      </Drawer>
    </div>
  )
}

import { Routes, Route, useNavigate } from 'react-router-dom'
import { Layout, Menu, Badge, Avatar, Dropdown } from 'antd'
import {
  DashboardOutlined,
  CiOutlined as FishOutlined,
  ContainerOutlined,
  ScheduleOutlined,
  CheckCircleOutlined,
  AlertOutlined,
  ToolOutlined,
  TeamOutlined,
  BarChartOutlined,
  BellOutlined,
  UserOutlined,
  LogoutOutlined
} from '@ant-design/icons'
import { useEffect, useState } from 'react'
import { useAppStore, api } from './store/appStore'
import Dashboard from './pages/Dashboard'
import AnimalManagement from './pages/AnimalManagement'
import PoolManagement from './pages/PoolManagement'
import FeedingPlan from './pages/FeedingPlan'
import PoolAssignment from './pages/PoolAssignment'
import ApprovalCenter from './pages/ApprovalCenter'
import WaterQualityMonitor from './pages/WaterQualityMonitor'
import DeviceManagement from './pages/DeviceManagement'
import MaintenanceOrder from './pages/MaintenanceOrder'
import EmployeeManagement from './pages/EmployeeManagement'
import ScheduleManagement from './pages/ScheduleManagement'
import StatisticsReport from './pages/StatisticsReport'
import './App.css'

const { Header, Sider, Content } = Layout

const menuItems = [
  { key: '/', icon: <DashboardOutlined />, label: '运营总览' },
  { key: '/animal', icon: <FishOutlined />, label: '动物档案管理' },
  { key: '/pool', icon: <ContainerOutlined />, label: '展池管理' },
  { key: '/feeding', icon: <ScheduleOutlined />, label: '投喂计划' },
  { key: '/assignment', icon: <ContainerOutlined />, label: '展池分配' },
  { key: '/approval', icon: <CheckCircleOutlined />, label: '审批中心' },
  { key: '/water', icon: <AlertOutlined />, label: '水质监测' },
  { key: '/device', icon: <ToolOutlined />, label: '设备管理' },
  { key: '/maintenance', icon: <ToolOutlined />, label: '维保工单' },
  { key: '/employee', icon: <TeamOutlined />, label: '员工管理' },
  { key: '/schedule', icon: <ScheduleOutlined />, label: '排班管理' },
  { key: '/statistics', icon: <BarChartOutlined />, label: '统计报告' },
]

function App() {
  const navigate = useNavigate()
  const [selectedKey, setSelectedKey] = useState('/')
  const { addNotification, setPendingApprovals, setAlerts } = useAppStore()

  useEffect(() => {
    const cleanup = api.realtime.onNotification((data) => {
      addNotification(data)
    })

    return cleanup
  }, [addNotification])

  useEffect(() => {
    fetchPendingApprovals()
    fetchAlerts()

    const interval = setInterval(() => {
      fetchPendingApprovals()
      fetchAlerts()
    }, 30000)

    return () => clearInterval(interval)
  }, [])

  const fetchPendingApprovals = async () => {
    try {
      const approvals = await api.approval.getPending()
      setPendingApprovals(approvals.length)
    } catch (e) {
      console.error('获取待审批数量失败:', e)
    }
  }

  const fetchAlerts = async () => {
    try {
      const alerts = await api.waterQuality.getAlerts('unhandled')
      setAlerts(alerts)
    } catch (e) {
      console.error('获取警报失败:', e)
    }
  }

  const handleMenuClick = ({ key }: { key: string }) => {
    setSelectedKey(key)
    navigate(key)
  }

  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '个人信息'
    },
    {
      type: 'divider' as const
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录'
    }
  ]

  return (
    <Layout className="app-layout">
      <Header className="app-header">
        <div className="header-left">
          <h1 className="app-title">
            <span className="logo">🐬</span>
            海洋馆智慧运营管理系统
          </h1>
        </div>
        <div className="header-right">
          <Badge count={useAppStore.getState().alerts.length} offset={[5, 2]}>
            <BellOutlined className="header-icon" />
          </Badge>
          <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
            <div className="user-info">
              <Avatar icon={<UserOutlined />} />
              <span className="username">张馆长</span>
            </div>
          </Dropdown>
        </div>
      </Header>
      <Layout>
        <Sider width={220} className="app-sider">
          <Menu
            mode="inline"
            selectedKeys={[selectedKey]}
            items={menuItems}
            onClick={handleMenuClick}
            className="side-menu"
          />
        </Sider>
        <Content className="app-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/animal" element={<AnimalManagement />} />
            <Route path="/pool" element={<PoolManagement />} />
            <Route path="/feeding" element={<FeedingPlan />} />
            <Route path="/assignment" element={<PoolAssignment />} />
            <Route path="/approval" element={<ApprovalCenter />} />
            <Route path="/water" element={<WaterQualityMonitor />} />
            <Route path="/device" element={<DeviceManagement />} />
            <Route path="/maintenance" element={<MaintenanceOrder />} />
            <Route path="/employee" element={<EmployeeManagement />} />
            <Route path="/schedule" element={<ScheduleManagement />} />
            <Route path="/statistics" element={<StatisticsReport />} />
          </Routes>
        </Content>
      </Layout>
    </Layout>
  )
}

export default App

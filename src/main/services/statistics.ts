import { prisma } from './database'
import dayjs from 'dayjs'
import jsPDF from 'jspdf'
import fs from 'fs'
import path from 'path'

export async function getVisitorStats(startDate: string, endDate: string, groupBy: string = 'day') {
  const start = dayjs(startDate).toDate()
  const end = dayjs(endDate).toDate()

  const visitors = await prisma.visitor.findMany({
    where: {
      date: {
        gte: start,
        lte: end
      }
    },
    orderBy: { date: 'asc' }
  })

  const grouped: Record<string, any> = {}

  for (const v of visitors) {
    let key: string
    if (groupBy === 'hour') {
      key = dayjs(v.date).format('YYYY-MM-DD HH:00')
    } else if (groupBy === 'day') {
      key = dayjs(v.date).format('YYYY-MM-DD')
    } else if (groupBy === 'zone') {
      key = v.zone
    } else {
      key = dayjs(v.date).format('YYYY-MM')
    }

    if (!grouped[key]) {
      grouped[key] = {
        key,
        totalVisitors: 0,
        avgDensity: 0,
        peakHour: 0,
        records: []
      }
    }

    grouped[key].totalVisitors += v.visitorCount
    grouped[key].records.push(v)
  }

  return Object.values(grouped).map(g => ({
    ...g,
    avgDensity: g.records.reduce((sum: number, r: any) => sum + r.density, 0) / g.records.length,
    peakHour: g.records.reduce((max: number, r: any) => Math.max(max, r.visitorCount), 0)
  }))
}

export async function getHealthStats(startDate: string, endDate: string) {
  const start = dayjs(startDate).toDate()
  const end = dayjs(endDate).toDate()

  const animals = await prisma.animal.findMany()
  const healthRecords = await prisma.healthRecord.findMany({
    where: {
      checkDate: {
        gte: start,
        lte: end
      }
    }
  })

  const statusCounts: Record<string, number> = {}
  for (const animal of animals) {
    statusCounts[animal.healthStatus] = (statusCounts[animal.healthStatus] || 0) + 1
  }

  const healthyCount = statusCounts['健康'] || 0
  const totalAnimals = animals.length
  const healthRate = totalAnimals > 0 ? (healthyCount / totalAnimals) * 100 : 0

  return {
    totalAnimals,
    healthRate: healthRate.toFixed(1),
    statusBreakdown: statusCounts,
    recentChecks: healthRecords.slice(0, 20),
    bySpecies: animals.reduce((acc: any, a) => {
      if (!acc[a.species]) acc[a.species] = { total: 0, healthy: 0 }
      acc[a.species].total++
      if (a.healthStatus === '健康') acc[a.species].healthy++
      return acc
    }, {})
  }
}

export async function getDeviceStats(startDate: string, endDate: string) {
  const start = dayjs(startDate).toDate()
  const end = dayjs(endDate).toDate()

  const devices = await prisma.device.findMany({
    include: { parts: true }
  })

  const workOrders = await prisma.maintenanceOrder.findMany({
    where: {
      createdAt: {
        gte: start,
        lte: end
      }
    }
  })

  const statusCounts: Record<string, number> = {}
  let totalRunHours = 0
  let totalUseCount = 0
  let maintenanceCount = 0

  for (const device of devices) {
    statusCounts[device.status] = (statusCounts[device.status] || 0) + 1
    totalRunHours += device.runHours
    totalUseCount += device.useCount
  }

  for (const order of workOrders) {
    if (order.status === '已完成') {
      maintenanceCount++
    }
  }

  const runningDevices = devices.filter(d => d.status === '正常运行').length
  const utilizationRate = devices.length > 0 ? (runningDevices / devices.length) * 100 : 0

  return {
    totalDevices: devices.length,
    runningDevices,
    utilizationRate: utilizationRate.toFixed(1),
    totalRunHours: totalRunHours.toFixed(1),
    totalUseCount,
    maintenanceCount,
    statusBreakdown: statusCounts,
    lowStockParts: devices.flatMap(d =>
      d.parts.filter(p => p.stock <= p.safetyStock)
    ),
    recentOrders: workOrders.slice(0, 20)
  }
}

export async function getHeatmapData(date: string) {
  const targetDate = dayjs(date)
  const zones = ['热带鱼展区', '鲨鱼池', '企鹅馆', '海豚表演池', '水母宫']

  const visitors = await prisma.visitor.findMany({
    where: {
      date: {
        gte: targetDate.startOf('day').toDate(),
        lte: targetDate.endOf('day').toDate()
      }
    }
  })

  const waterQuality = await prisma.waterQualityRecord.findMany({
    where: {
      timestamp: {
        gte: targetDate.startOf('day').toDate(),
        lte: targetDate.endOf('day').toDate()
      }
    },
    include: { pool: true }
  })

  const visitorHeatmap: number[][] = []
  const waterHeatmap: number[][] = []

  for (let h = 0; h < 24; h++) {
    const visitorRow: number[] = []
    const waterRow: number[] = []

    for (const zone of zones) {
      const hourVisitors = visitors.filter(v => v.hour === h && v.zone === zone)
      const avgDensity = hourVisitors.length > 0
        ? hourVisitors.reduce((sum, v) => sum + v.density, 0) / hourVisitors.length
        : 0
      visitorRow.push(avgDensity)

      const poolRecords = waterQuality.filter(w => w.pool?.name === zone && w.timestamp.getHours() === h)
      const avgTemp = poolRecords.length > 0
        ? poolRecords.reduce((sum, w) => sum + w.temperature, 0) / poolRecords.length
        : 24
      waterRow.push(avgTemp)
    }

    visitorHeatmap.push(visitorRow)
    waterHeatmap.push(waterRow)
  }

  return {
    zones,
    hours: Array.from({ length: 24 }, (_, i) => `${i}:00`),
    visitorHeatmap,
    waterHeatmap
  }
}

export async function generateMonthlyReport(year: number, month: number) {
  const startDate = dayjs(`${year}-${month}-01`)
  const endDate = startDate.endOf('month')

  const [visitorStats, healthStats, deviceStats] = await Promise.all([
    getVisitorStats(startDate.format('YYYY-MM-DD'), endDate.format('YYYY-MM-DD'), 'day'),
    getHealthStats(startDate.format('YYYY-MM-DD'), endDate.format('YYYY-MM-DD')),
    getDeviceStats(startDate.format('YYYY-MM-DD'), endDate.format('YYYY-MM-DD'))
  ])

  const totalVisitors = visitorStats.reduce((sum, s) => sum + s.totalVisitors, 0)
  const avgDailyVisitors = visitorStats.length > 0 ? totalVisitors / visitorStats.length : 0

  const reportData = {
    year,
    month,
    summary: {
      totalVisitors,
      avgDailyVisitors: avgDailyVisitors.toFixed(0),
      animalHealthRate: healthStats.healthRate,
      deviceUtilizationRate: deviceStats.utilizationRate,
      maintenanceCount: deviceStats.maintenanceCount
    },
    visitorStats,
    healthStats,
    deviceStats,
    generatedAt: new Date().toISOString()
  }

  const report = await prisma.monthlyReport.create({
    data: {
      year,
      month,
      content: JSON.stringify(reportData),
      generatedBy: '系统'
    }
  })

  return { ...report, data: reportData }
}

export async function exportPDF(reportId: number) {
  const report = await prisma.monthlyReport.findUnique({
    where: { id: reportId }
  })

  if (!report) throw new Error('报告不存在')

  const data = JSON.parse(report.content)

  const doc = new jsPDF()
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()

  doc.setFontSize(20)
  doc.text(`海洋馆运营月度报告 - ${data.year}年${data.month}月`, pageWidth / 2, 20, { align: 'center' })

  doc.setFontSize(14)
  doc.text('一、运营概览', 20, 40)

  doc.setFontSize(12)
  const summaryY = 55
  doc.text(`总游客量: ${data.summary.totalVisitors} 人次`, 25, summaryY)
  doc.text(`日均游客量: ${data.summary.avgDailyVisitors} 人次`, 25, summaryY + 8)
  doc.text(`动物健康达标率: ${data.summary.animalHealthRate}%`, 25, summaryY + 16)
  doc.text(`设备利用率: ${data.summary.deviceUtilizationRate}%`, 25, summaryY + 24)
  doc.text(`设备维保次数: ${data.summary.maintenanceCount} 次`, 25, summaryY + 32)

  doc.setFontSize(14)
  doc.text('二、游客统计', 20, summaryY + 55)

  doc.setFontSize(10)
  let tableY = summaryY + 70
  doc.text('日期', 25, tableY)
  doc.text('游客量', 80, tableY)
  doc.text('平均密度', 130, tableY)
  doc.line(20, tableY + 3, pageWidth - 20, tableY + 3)

  tableY += 10
  for (const stat of data.visitorStats.slice(0, 15)) {
    if (tableY > pageHeight - 30) {
      doc.addPage()
      tableY = 30
    }
    doc.text(stat.key, 25, tableY)
    doc.text(stat.totalVisitors.toString(), 80, tableY)
    doc.text(stat.avgDensity.toFixed(2) + ' 人/㎡', 130, tableY)
    tableY += 7
  }

  doc.setFontSize(14)
  if (tableY > pageHeight - 60) {
    doc.addPage()
    tableY = 30
  }
  doc.text('三、动物健康状况', 20, tableY + 10)

  tableY += 25
  doc.setFontSize(10)
  for (const [status, count] of Object.entries(data.healthStats.statusBreakdown)) {
    doc.text(`${status}: ${count} 只`, 25, tableY)
    tableY += 7
  }

  doc.setFontSize(14)
  if (tableY > pageHeight - 60) {
    doc.addPage()
    tableY = 30
  }
  doc.text('四、设备运行状况', 20, tableY + 10)

  tableY += 25
  doc.setFontSize(10)
  doc.text(`设备总数: ${data.deviceStats.totalDevices} 台`, 25, tableY)
  doc.text(`运行中: ${data.deviceStats.runningDevices} 台`, 25, tableY + 7)
  doc.text(`累计运行时长: ${data.deviceStats.totalRunHours} 小时`, 25, tableY + 14)
  doc.text(`累计使用次数: ${data.deviceStats.totalUseCount} 次`, 25, tableY + 21)

  doc.setFontSize(10)
  doc.text(`报告生成时间: ${new Date().toLocaleString()}`, pageWidth / 2, pageHeight - 20, { align: 'center' })

  const reportsDir = path.join(process.cwd(), 'reports')
  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true })
  }

  const filePath = path.join(reportsDir, `monthly_report_${data.year}_${data.month}.pdf`)
  doc.save(filePath)

  await prisma.monthlyReport.update({
    where: { id: reportId },
    data: { filePath }
  })

  return filePath
}

export async function getReports() {
  return prisma.monthlyReport.findMany({
    orderBy: { createdAt: 'desc' }
  })
}

export async function getMonthlyComparison(months: number = 6) {
  const result: any[] = []
  const now = dayjs()

  for (let i = months - 1; i >= 0; i--) {
    const target = now.subtract(i, 'month')
    const startDate = target.startOf('month')
    const endDate = target.endOf('month')

    const [visitorList, deviceList, alerts] = await Promise.all([
      prisma.visitor.findMany({
        where: { date: { gte: startDate.toDate(), lte: endDate.toDate() } }
      }),
      prisma.device.findMany({ include: { parts: true } }),
      prisma.waterQualityAlert.findMany({
        where: { createdAt: { gte: startDate.toDate(), lte: endDate.toDate() } }
      })
    ])

    const totalVisitors = visitorList.reduce((sum, v) => sum + v.visitorCount, 0)
    const runningDevices = deviceList.filter(d => d.status === '正常运行').length
    const utilization = deviceList.length > 0
      ? Number(((runningDevices / deviceList.length) * 100).toFixed(1))
      : 0

    result.push({
      month: target.format('YYYY-MM'),
      monthLabel: `${target.month() + 1}月`,
      totalVisitors,
      avgDailyVisitors: Math.round(totalVisitors / endDate.date()),
      deviceUtilization: utilization,
      waterAlertCount: alerts.length,
      criticalAlertCount: alerts.filter(a => a.level === '一级').length,
      runningDevices,
      totalDevices: deviceList.length
    })
  }

  return result
}

import { prisma } from './database'
import { showNotification } from '..'
import dayjs from 'dayjs'

const THRESHOLDS = {
  temperature: { min: 20, max: 28, warning: 2 },
  ph: { min: 6.5, max: 8.5, warning: 0.3 },
  ammonia: { max: 0.1, warning: 0.02 }
}

let monitorInterval: NodeJS.Timeout | null = null

export function startWaterQualityMonitoring() {
  if (monitorInterval) return

  console.log('水质监测系统启动...')

  monitorInterval = setInterval(async () => {
    await simulateSensorData()
    await checkWaterQuality()
  }, 60000)

  simulateSensorData()
  checkWaterQuality()
}

export function stopWaterQualityMonitoring() {
  if (monitorInterval) {
    clearInterval(monitorInterval)
    monitorInterval = null
  }
}

async function simulateSensorData() {
  const pools = await prisma.exhibitPool.findMany({
    where: { status: { in: ['正常展示', '隔离区'] } }
  })

  for (const pool of pools) {
    const baseTemp = pool.poolType === '特殊展区' ? 18 : 24
    const basePh = 7.2
    const baseAmmonia = 0.03

    const variation = Math.random() * 0.1 - 0.05

    let temperature = baseTemp + (Math.random() * 6 - 3)
    let ph = basePh + (Math.random() * 0.6 - 0.3)
    let ammonia = baseAmmonia + Math.random() * 0.05

    if (Math.random() < 0.05) {
      temperature += (Math.random() - 0.5) * 10
      ph += (Math.random() - 0.5) * 2
      ammonia += Math.random() * 0.15
    }

    const isNormal =
      temperature >= THRESHOLDS.temperature.min &&
      temperature <= THRESHOLDS.temperature.max &&
      ph >= THRESHOLDS.ph.min &&
      ph <= THRESHOLDS.ph.max &&
      ammonia <= THRESHOLDS.ammonia.max

    let alertLevel = null
    if (!isNormal) {
      const tempDeviation = Math.max(
        Math.abs(temperature - THRESHOLDS.temperature.min),
        Math.abs(temperature - THRESHOLDS.temperature.max)
      )
      const phDeviation = Math.max(
        Math.abs(ph - THRESHOLDS.ph.min),
        Math.abs(ph - THRESHOLDS.ph.max)
      )
      const ammoniaDeviation = Math.max(0, ammonia - THRESHOLDS.ammonia.max)

      if (tempDeviation > 5 || phDeviation > 1 || ammoniaDeviation > 0.1) {
        alertLevel = '三级警报'
      } else if (tempDeviation > 3 || phDeviation > 0.5 || ammoniaDeviation > 0.05) {
        alertLevel = '二级警报'
      } else {
        alertLevel = '一级警报'
      }
    }

    const record = await prisma.waterQualityRecord.create({
      data: {
        poolId: pool.id,
        temperature: Math.round(temperature * 100) / 100,
        ph: Math.round(ph * 100) / 100,
        ammonia: Math.round(ammonia * 1000) / 1000,
        isNormal,
        alertLevel
      }
    })

    if (alertLevel) {
      await createAlert(record, alertLevel)
    }
  }
}

async function createAlert(record: any, level: string) {
  const existingAlert = await prisma.waterQualityAlert.findFirst({
    where: {
      recordId: record.id
    }
  })

  if (existingAlert) return

  const pool = await prisma.exhibitPool.findUnique({ where: { id: record.poolId } })

  let message = ''
  if (record.temperature < THRESHOLDS.temperature.min || record.temperature > THRESHOLDS.temperature.max) {
    message += `温度异常(${record.temperature}°C) `
  }
  if (record.ph < THRESHOLDS.ph.min || record.ph > THRESHOLDS.ph.max) {
    message += `pH异常(${record.ph}) `
  }
  if (record.ammonia > THRESHOLDS.ammonia.max) {
    message += `氨氮超标(${record.ammonia}mg/L) `
  }

  const alert = await prisma.waterQualityAlert.create({
    data: {
      recordId: record.id,
      level,
      message: `${pool?.name}: ${message.trim()}`
    }
  })

  showNotification(`水质${level}`, `${pool?.name}: ${message.trim()}`)

  if (level === '二级警报' || level === '三级警报') {
    await startAutoFiltration(record.poolId)
  }
}

async function startAutoFiltration(poolId: number) {
  const devices = await prisma.device.findMany({
    where: {
      poolId,
      deviceType: '循环过滤系统',
      status: { in: ['正常运行', '待机'] }
    }
  })

  for (const device of devices) {
    await prisma.device.update({
      where: { id: device.id },
      data: {
        status: '正常运行',
        runHours: device.runHours + 0.5,
        useCount: device.useCount + 1
      }
    })
  }

  const record = await prisma.waterQualityRecord.findFirst({
    where: { poolId },
    orderBy: { timestamp: 'desc' }
  })

  if (record) {
    await prisma.waterQualityRecord.update({
      where: { id: record.id },
      data: {
        processed: true,
        processNote: '已自动启动循环过滤系统'
      }
    })
  }
}

async function checkWaterQuality() {
  const devices = await prisma.device.findMany({
    where: {
      deviceType: '循环过滤系统',
      status: '正常运行'
    },
    include: { pool: true }
  })

  for (const device of devices) {
    if (!device.pool) continue

    const latestRecord = await prisma.waterQualityRecord.findFirst({
      where: { poolId: device.pool.id },
      orderBy: { timestamp: 'desc' }
    })

    if (latestRecord?.isNormal && latestRecord.timestamp < dayjs().subtract(30, 'minute').toDate()) {
      await prisma.device.update({
        where: { id: device.id },
        data: { status: '待机' }
      })
    }
  }
}

export async function getWaterQualityRecords(poolId?: number, limit: number = 100) {
  const where: any = {}
  if (poolId) where.poolId = poolId

  return prisma.waterQualityRecord.findMany({
    where,
    include: { pool: true },
    orderBy: { timestamp: 'desc' },
    take: limit
  })
}

export async function getLatestWaterQuality(poolId: number) {
  return prisma.waterQualityRecord.findFirst({
    where: { poolId },
    orderBy: { timestamp: 'desc' }
  })
}

export async function getAlerts(status?: string) {
  const where: any = {}
  if (status === 'unhandled') {
    where.handled = false
  }

  return prisma.waterQualityAlert.findMany({
    where,
    include: { record: { include: { pool: true } } },
    orderBy: { createdAt: 'desc' },
    take: 50
  })
}

export async function acknowledgeAlert(alertId: number, handler: string) {
  return prisma.waterQualityAlert.update({
    where: { id: alertId },
    data: {
      acknowledged: true,
      handler
    }
  })
}

export async function handleAlert(alertId: number, handler: string, note: string) {
  const alert = await prisma.waterQualityAlert.update({
    where: { id: alertId },
    data: {
      handled: true,
      handler,
      handleNote: note,
      updatedAt: new Date()
    }
  })

  if (alert.recordId) {
    await prisma.waterQualityRecord.update({
      where: { id: alert.recordId },
      data: {
        processed: true,
        processNote: note
      }
    })
  }

  return alert
}

export async function startFiltration(poolId: number) {
  await startAutoFiltration(poolId)
  return true
}

import { prisma } from './database'
import { showNotification } from '..'
import dayjs from 'dayjs'

export async function generateMaintenanceOrders() {
  const devices = await prisma.device.findMany({
    where: {
      status: { in: ['正常运行', '待机'] },
      OR: [
        {
          runHours: {
            gte: prisma.device.fields.maintainCycle
          }
        },
        {
          lastMaintainAt: {
            lte: dayjs().subtract(30, 'day').toDate()
          }
        },
        {
          useCount: {
            gte: 1000
          }
        }
      ]
    }
  })

  const orders: any[] = []

  for (const device of devices) {
    const existingOrder = await prisma.maintenanceOrder.findFirst({
      where: {
        deviceId: device.id,
        status: { in: ['待分配', '进行中', '待确认'] }
      }
    })

    if (existingOrder) continue

    const hoursSinceMaintain = device.lastMaintainAt
      ? (Date.now() - device.lastMaintainAt.getTime()) / (1000 * 60 * 60)
      : device.runHours

    let priority = '中'
    if (hoursSinceMaintain > device.maintainCycle * 1.5 || device.useCount > 2000) {
      priority = '高'
    } else if (hoursSinceMaintain > device.maintainCycle) {
      priority = '中'
    } else {
      priority = '低'
    }

    const order = await prisma.maintenanceOrder.create({
      data: {
        deviceId: device.id,
        orderType: '定期维保',
        priority,
        status: '待分配',
        notes: `设备已运行 ${device.runHours.toFixed(1)} 小时，累计使用 ${device.useCount} 次，需进行定期维保`
      }
    })

    orders.push(order)
    showNotification('维保工单', `${device.name} 需要维保，优先级: ${priority}`)
  }

  return orders
}

export async function assignMaintenanceOrder(orderId: number, team: string) {
  const order = await prisma.maintenanceOrder.update({
    where: { id: orderId },
    data: {
      assignTeam: team,
      status: '进行中',
      startTime: new Date()
    },
    include: { device: true }
  })

  if (order.device) {
    await prisma.device.update({
      where: { id: order.deviceId },
      data: { status: '维修中' }
    })
  }

  showNotification('工单已分配', `${order.device?.name} 维保工单已分配给 ${team}`)
  return order
}

export async function completeMaintenanceOrder(orderId: number, data: any) {
  const order = await prisma.maintenanceOrder.findUnique({
    where: { id: orderId },
    include: { device: true }
  })

  if (!order) throw new Error('工单不存在')

  const updatedOrder = await prisma.maintenanceOrder.update({
    where: { id: orderId },
    data: {
      status: '已完成',
      endTime: new Date(),
      cost: data.cost || 0,
      notes: data.notes,
      partsUsed: data.partsUsed ? JSON.stringify(data.partsUsed) : undefined
    }
  })

  if (data.partsUsed && Array.isArray(data.partsUsed)) {
    for (const partUsed of data.partsUsed) {
      const part = await prisma.devicePart.findUnique({
        where: { id: partUsed.partId }
      })
      if (part) {
        const newStock = Math.max(0, part.stock - partUsed.quantity)
        await prisma.devicePart.update({
          where: { id: partUsed.partId },
          data: { stock: newStock }
        })

        if (newStock <= part.safetyStock) {
          showNotification('库存预警', `${part.name} 库存不足，当前库存: ${newStock}${part.unit}`)
        }
      }
    }
  }

  if (order.device) {
    await prisma.device.update({
      where: { id: order.deviceId },
      data: {
        status: '正常运行',
        lastMaintainAt: new Date(),
        nextMaintainAt: dayjs().add(order.device.maintainCycle, 'hour').toDate(),
        runHours: 0,
        useCount: 0
      }
    })
  }

  showNotification('维保完成', `${order.device?.name} 维保已完成`)
  return updatedOrder
}

export async function checkAndGenerateMaintenanceOrders() {
  setInterval(async () => {
    await generateMaintenanceOrders()
  }, 24 * 60 * 60 * 1000)
}

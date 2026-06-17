import { ipcMain } from 'electron'
import { prisma } from '../services/database'
import { showNotification } from '..'
import {
  getWaterQualityRecords,
  getLatestWaterQuality,
  getAlerts,
  acknowledgeAlert,
  handleAlert,
  startFiltration
} from '../services/waterMonitor'
import {
  generateMaintenanceOrders,
  assignMaintenanceOrder,
  completeMaintenanceOrder
} from '../services/maintenance'
import {
  generateSchedule,
  createShiftChangeRequest,
  approveShiftChange,
  rejectShiftChange
} from '../services/scheduling'
import {
  getVisitorStats,
  getHealthStats,
  getDeviceStats,
  getHeatmapData,
  generateMonthlyReport,
  exportPDF,
  getReports,
  getMonthlyComparison
} from '../services/statistics'
import dayjs from 'dayjs'

export function registerIpcHandlers() {
  // 动物档案
  ipcMain.handle('animal:getAll', async () => {
    return prisma.animal.findMany({ include: { exhibitPool: true } })
  })

  ipcMain.handle('animal:getById', async (_, id: number) => {
    return prisma.animal.findUnique({ where: { id }, include: { exhibitPool: true } })
  })

  ipcMain.handle('animal:create', async (_, data: any) => {
    return prisma.animal.create({ data })
  })

  ipcMain.handle('animal:update', async (_, id: number, data: any) => {
    return prisma.animal.update({ where: { id }, data })
  })

  ipcMain.handle('animal:delete', async (_, id: number) => {
    await prisma.animal.delete({ where: { id } })
    return true
  })

  ipcMain.handle('animal:getHealthRecords', async (_, animalId: number) => {
    return prisma.healthRecord.findMany({
      where: { animalId },
      orderBy: { checkDate: 'desc' }
    })
  })

  ipcMain.handle('animal:addHealthRecord', async (_, data: any) => {
    return prisma.healthRecord.create({ data })
  })

  // 展池
  ipcMain.handle('pool:getAll', async () => {
    return prisma.exhibitPool.findMany({ include: { animals: true } })
  })

  ipcMain.handle('pool:getById', async (_, id: number) => {
    return prisma.exhibitPool.findUnique({ where: { id }, include: { animals: true } })
  })

  ipcMain.handle('pool:create', async (_, data: any) => {
    return prisma.exhibitPool.create({ data })
  })

  ipcMain.handle('pool:update', async (_, id: number, data: any) => {
    return prisma.exhibitPool.update({ where: { id }, data })
  })

  ipcMain.handle('pool:delete', async (_, id: number) => {
    await prisma.exhibitPool.delete({ where: { id } })
    return true
  })

  ipcMain.handle('pool:getAvailable', async () => {
    return prisma.exhibitPool.findMany({
      where: {
        status: '正常展示',
        nextCleanTime: {
          gt: new Date()
        }
      }
    })
  })

  ipcMain.handle('pool:getIsolation', async () => {
    return prisma.exhibitPool.findMany({
      where: { poolType: '隔离区', status: '隔离区' }
    })
  })

  // 投喂计划
  ipcMain.handle('feedingPlan:generate', async (_, date: string) => {
    const animals = await prisma.animal.findMany({ where: { healthStatus: { not: '患病' } } })
    const plans: any[] = []

    for (const animal of animals) {
      try {
        const habits = JSON.parse(animal.feedingHabits)
        for (const time of habits.times) {
          const [hour, minute] = time.split(':')
          const feedingTime = dayjs(date).hour(parseInt(hour)).minute(parseInt(minute)).toDate()

          const plan = await prisma.feedingPlan.create({
            data: {
              animalId: animal.id,
              planDate: dayjs(date).toDate(),
              feedingTime,
              foodType: habits.food,
              foodAmount: habits.amountPerMeal,
              status: '待执行',
              notes: `根据${animal.species}自然习性自动生成`
            }
          })
          plans.push(plan)

          await prisma.approval.create({
            data: {
              type: '投喂计划',
              relatedId: plan.id,
              applicant: '系统',
              applicantRole: '系统',
              status: '待审批'
            }
          })
        }
      } catch (e) {
        console.error('解析投喂习性失败:', e)
      }
    }

    return plans
  })

  ipcMain.handle('feedingPlan:getAll', async (_, params?: any) => {
    const where: any = {}
    if (params?.status) where.status = params.status
    if (params?.startDate) where.planDate = { gte: new Date(params.startDate) }
    if (params?.endDate) where.planDate = { ...where.planDate, lte: new Date(params.endDate) }

    return prisma.feedingPlan.findMany({
      where,
      include: { animal: true },
      orderBy: { feedingTime: 'asc' }
    })
  })

  ipcMain.handle('feedingPlan:getById', async (_, id: number) => {
    return prisma.feedingPlan.findUnique({ where: { id }, include: { animal: true } })
  })

  ipcMain.handle('feedingPlan:update', async (_, id: number, data: any) => {
    return prisma.feedingPlan.update({ where: { id }, data })
  })

  ipcMain.handle('feedingPlan:confirm', async (_, id: number, operator: string) => {
    return prisma.feedingPlan.update({
      where: { id },
      data: { status: '已执行', confirmedBy: operator }
    })
  })

  ipcMain.handle('feedingPlan:cancel', async (_, id: number, reason: string) => {
    return prisma.feedingPlan.update({
      where: { id },
      data: { status: '已取消', notes: reason }
    })
  })

  // 展池分配
  ipcMain.handle('poolAssignment:generate', async () => {
    const animals = await prisma.animal.findMany()
    const pools = await prisma.exhibitPool.findMany({
      where: { status: { in: ['正常展示', '隔离区'] } }
    })
    const assignments: any[] = []

    const twoHoursAgo = dayjs().subtract(2, 'hour').toDate()

    for (const animal of animals) {
      let targetPool = null

      if (animal.isPregnant || animal.healthStatus === '孕期') {
        targetPool = pools.find(p => p.poolType === '隔离区')
      } else {
        const availablePools = pools.filter(p =>
          p.poolType !== '隔离区' &&
          (!p.lastCleaned || p.lastCleaned < twoHoursAgo) &&
          p.status === '正常展示'
        )

        if (availablePools.length > 0) {
          targetPool = availablePools[Math.floor(Math.random() * availablePools.length)]
        }
      }

      if (targetPool) {
        const assignment = await prisma.poolAssignment.create({
          data: {
            poolId: targetPool.id,
            animalId: animal.id,
            startDate: dayjs().toDate(),
            endDate: dayjs().add(7, 'day').toDate(),
            status: '待审批',
            notes: animal.isPregnant ? '孕期个体，已分配至隔离区' : '根据客流密度和清洁周期自动分配'
          }
        })
        assignments.push(assignment)

        await prisma.approval.create({
          data: {
            type: '展池分配',
            relatedId: assignment.id,
            applicant: '系统',
            applicantRole: '系统',
            status: '待审批'
          }
        })
      }
    }

    return assignments
  })

  ipcMain.handle('poolAssignment:getAll', async (_, params?: any) => {
    const where: any = {}
    if (params?.status) where.status = params.status

    return prisma.poolAssignment.findMany({
      where,
      include: { pool: true, animal: true },
      orderBy: { createdAt: 'desc' }
    })
  })

  ipcMain.handle('poolAssignment:getById', async (_, id: number) => {
    return prisma.poolAssignment.findUnique({
      where: { id },
      include: { pool: true, animal: true }
    })
  })

  ipcMain.handle('poolAssignment:update', async (_, id: number, data: any) => {
    return prisma.poolAssignment.update({ where: { id }, data })
  })

  // 审批
  ipcMain.handle('approval:getAll', async (_, params?: any) => {
    const where: any = {}
    if (params?.status) where.status = params.status
    if (params?.type) where.type = params.type

    return prisma.approval.findMany({
      where,
      orderBy: { createdAt: 'desc' }
    })
  })

  ipcMain.handle('approval:getPending', async () => {
    return prisma.approval.findMany({
      where: { status: '待审批' },
      orderBy: { createdAt: 'desc' }
    })
  })

  ipcMain.handle('approval:approve', async (_, id: number, approver: string, comment?: string) => {
    const approval = await prisma.approval.update({
      where: { id },
      data: {
        status: '已批准',
        approver,
        approverRole: '馆长',
        approvalAt: new Date(),
        approvalComment: comment
      }
    })

    if (approval.type === '投喂计划') {
      await prisma.feedingPlan.update({
        where: { id: approval.relatedId },
        data: { status: '待执行' }
      })
    } else if (approval.type === '展池分配') {
      const assignment = await prisma.poolAssignment.findUnique({
        where: { id: approval.relatedId }
      })
      if (assignment) {
        let updateData: any = { status: '已批准', approvalBy: approver, approvalAt: new Date() }

        try {
          if (approval.adjustmentNote && approval.adjustmentNote.startsWith('{')) {
            const pendingWrapper = JSON.parse(approval.adjustmentNote)
            if (pendingWrapper._pendingData) {
              const pending = pendingWrapper._pendingData
              if (pending.poolId) updateData.poolId = pending.poolId
              if (pending.notes) updateData.notes = pending.notes
            }
          }
        } catch (e) { /* 不是JSON格式，按原逻辑处理 */ }

        const updatedAssignment = await prisma.poolAssignment.update({
          where: { id: approval.relatedId },
          data: updateData
        })
        await prisma.animal.update({
          where: { id: updatedAssignment.animalId },
          data: { exhibitPoolId: updatedAssignment.poolId }
        })
      }
    } else if (approval.type === '调班申请') {
      let approverId = parseInt(approver) || 0
      if (!approverId) {
        const matched = await prisma.employee.findFirst({
          where: { OR: [{ name: approver }, { position: { contains: approver } }] },
          orderBy: { id: 'asc' }
        })
        approverId = matched?.id || 1
      }
      await prisma.shiftChangeRequest.update({
        where: { id: approval.relatedId },
        data: {
          status: '已批准',
          approverId,
          approvalAt: new Date(),
          approvalComment: comment
        }
      })
      try {
        await approveShiftChange(approval.relatedId, approverId, comment)
      } catch (e) {
        console.error('同步调班审批结果失败:', e)
      }
    }

    showNotification('审批通过', `${approval.type} #${approval.relatedId} 已通过审批`)
    return approval
  })

  ipcMain.handle('approval:reject', async (_, id: number, approver: string, comment: string) => {
    const approval = await prisma.approval.update({
      where: { id },
      data: {
        status: '已拒绝',
        approver,
        approverRole: '馆长',
        approvalAt: new Date(),
        approvalComment: comment
      }
    })

    if (approval.type === '投喂计划') {
      await prisma.feedingPlan.update({
        where: { id: approval.relatedId },
        data: { status: '已取消' }
      })
    } else if (approval.type === '展池分配') {
      await prisma.poolAssignment.update({
        where: { id: approval.relatedId },
        data: { status: '已拒绝' }
      })
    } else if (approval.type === '调班申请') {
      let approverId = parseInt(approver) || 0
      if (!approverId) {
        const matched = await prisma.employee.findFirst({
          where: { OR: [{ name: approver }, { position: { contains: approver } }] },
          orderBy: { id: 'asc' }
        })
        approverId = matched?.id || 1
      }
      try {
        await rejectShiftChange(approval.relatedId, approverId, comment)
      } catch (e) {
        await prisma.shiftChangeRequest.update({
          where: { id: approval.relatedId },
          data: {
            status: '已拒绝',
            approverId,
            approvalAt: new Date(),
            approvalComment: comment
          }
        })
      }
    }

    showNotification('审批拒绝', `${approval.type} #${approval.relatedId} 已被拒绝`)
    return approval
  })

  ipcMain.handle('approval:requestAdjustment', async (_, id: number, note: string, applicant: string, pendingData?: any) => {
    const approval = await prisma.approval.update({
      where: { id },
      data: {
        status: '已调整',
        adjustmentNote: note,
        applicant,
        createdAt: new Date()
      }
    })

    const adjustmentNote = pendingData
      ? JSON.stringify({ _pendingData: pendingData, _note: note })
      : note

    await prisma.approval.create({
      data: {
        type: approval.type,
        relatedId: approval.relatedId,
        applicant,
        applicantRole: '员工',
        status: '待审批',
        adjustmentNote
      }
    })

    showNotification('调整申请', `${approval.type} #${approval.relatedId} 已申请调整，等待审批`)
    return approval
  })

  // 水质监测
  ipcMain.handle('waterQuality:getRecords', async (_, poolId?: number, limit?: number) => {
    return getWaterQualityRecords(poolId, limit)
  })

  ipcMain.handle('waterQuality:getLatest', async (_, poolId: number) => {
    return getLatestWaterQuality(poolId)
  })

  ipcMain.handle('waterQuality:getAlerts', async (_, status?: string) => {
    return getAlerts(status)
  })

  ipcMain.handle('waterQuality:acknowledgeAlert', async (_, alertId: number, handler: string) => {
    return acknowledgeAlert(alertId, handler)
  })

  ipcMain.handle('waterQuality:handleAlert', async (_, alertId: number, handler: string, note: string) => {
    return handleAlert(alertId, handler, note)
  })

  ipcMain.handle('waterQuality:startFiltration', async (_, poolId: number) => {
    return startFiltration(poolId)
  })

  // 设备管理
  ipcMain.handle('device:getAll', async (_, params?: any) => {
    const where: any = {}
    if (params?.status) where.status = params.status
    if (params?.deviceType) where.deviceType = params.deviceType

    return prisma.device.findMany({
      where,
      include: { pool: true, parts: true }
    })
  })

  ipcMain.handle('device:getById', async (_, id: number) => {
    return prisma.device.findUnique({
      where: { id },
      include: { pool: true, parts: true, workOrders: true }
    })
  })

  ipcMain.handle('device:create', async (_, data: any) => {
    return prisma.device.create({ data })
  })

  ipcMain.handle('device:update', async (_, id: number, data: any) => {
    return prisma.device.update({ where: { id }, data })
  })

  ipcMain.handle('device:getParts', async (_, deviceId: number) => {
    return prisma.devicePart.findMany({
      where: { deviceId },
      include: { device: true }
    })
  })

  ipcMain.handle('device:updatePartStock', async (_, partId: number, stock: number) => {
    const part = await prisma.devicePart.update({
      where: { id: partId },
      data: { stock }
    })

    if (stock <= part.safetyStock) {
      showNotification('库存预警', `${part.name} 库存不足，当前库存: ${stock}${part.unit}`)
    }

    return part
  })

  ipcMain.handle('device:getLowStockParts', async () => {
    return prisma.devicePart.findMany({
      where: {
        stock: { lte: prisma.devicePart.fields.safetyStock }
      },
      include: { device: true }
    })
  })

  // 维保工单
  ipcMain.handle('maintenanceOrder:generateAuto', async () => {
    return generateMaintenanceOrders()
  })

  ipcMain.handle('maintenanceOrder:getAll', async (_, params?: any) => {
    const where: any = {}
    if (params?.status) where.status = params.status
    if (params?.priority) where.priority = params.priority

    return prisma.maintenanceOrder.findMany({
      where,
      include: { device: true },
      orderBy: { createdAt: 'desc' }
    })
  })

  ipcMain.handle('maintenanceOrder:getById', async (_, id: number) => {
    return prisma.maintenanceOrder.findUnique({
      where: { id },
      include: { device: true }
    })
  })

  ipcMain.handle('maintenanceOrder:create', async (_, data: any) => {
    return prisma.maintenanceOrder.create({ data })
  })

  ipcMain.handle('maintenanceOrder:update', async (_, id: number, data: any) => {
    return prisma.maintenanceOrder.update({ where: { id }, data })
  })

  ipcMain.handle('maintenanceOrder:assign', async (_, id: number, team: string) => {
    return assignMaintenanceOrder(id, team)
  })

  ipcMain.handle('maintenanceOrder:complete', async (_, id: number, data: any) => {
    return completeMaintenanceOrder(id, data)
  })

  // 员工管理
  ipcMain.handle('employee:getAll', async (_, params?: any) => {
    const where: any = {}
    if (params?.position) where.position = params.position
    if (params?.department) where.department = params.department
    if (params?.status) where.status = params.status

    return prisma.employee.findMany({ where })
  })

  ipcMain.handle('employee:getById', async (_, id: number) => {
    return prisma.employee.findUnique({ where: { id } })
  })

  ipcMain.handle('employee:create', async (_, data: any) => {
    return prisma.employee.create({ data })
  })

  ipcMain.handle('employee:update', async (_, id: number, data: any) => {
    return prisma.employee.update({ where: { id }, data })
  })

  ipcMain.handle('employee:getByPosition', async (_, position: string) => {
    return prisma.employee.findMany({
      where: { position, status: '在职' }
    })
  })

  // 排班管理
  ipcMain.handle('schedule:generate', async (_, startDate: string, endDate: string) => {
    return generateSchedule(startDate, endDate)
  })

  ipcMain.handle('schedule:getAll', async (_, params?: any) => {
    const where: any = {}
    if (params?.startDate) where.date = { gte: new Date(params.startDate) }
    if (params?.endDate) where.date = { ...where.date, lte: new Date(params.endDate) }

    return prisma.workSchedule.findMany({
      where,
      include: { employee: true },
      orderBy: { date: 'asc' }
    })
  })

  ipcMain.handle('schedule:getByEmployee', async (_, employeeId: number, startDate?: string, endDate?: string) => {
    const where: any = { employeeId }
    if (startDate) where.date = { gte: new Date(startDate) }
    if (endDate) where.date = { ...where.date, lte: new Date(endDate) }

    return prisma.workSchedule.findMany({
      where,
      include: { employee: true },
      orderBy: { date: 'asc' }
    })
  })

  ipcMain.handle('schedule:update', async (_, id: number, data: any) => {
    return prisma.workSchedule.update({ where: { id }, data })
  })

  ipcMain.handle('schedule:getShiftChangeRequests', async (_, params?: any) => {
    const where: any = {}
    if (params?.status) where.status = params.status

    return prisma.shiftChangeRequest.findMany({
      where,
      include: {
        applicant: true,
        targetEmployee: true,
        approver: true
      },
      orderBy: { createdAt: 'desc' }
    })
  })

  ipcMain.handle('schedule:createShiftChangeRequest', async (_, data: any) => {
    const request = await createShiftChangeRequest(data)

    await prisma.approval.create({
      data: {
        type: '调班申请',
        relatedId: request.id,
        applicant: data.applicantId.toString(),
        applicantRole: '员工',
        status: '待审批'
      }
    })

    return request
  })

  ipcMain.handle('schedule:approveShiftChange', async (_, id: number, approverId: number, comment?: string) => {
    return approveShiftChange(id, approverId, comment)
  })

  ipcMain.handle('schedule:rejectShiftChange', async (_, id: number, approverId: number, comment: string) => {
    return rejectShiftChange(id, approverId, comment)
  })

  // 统计报告
  ipcMain.handle('statistics:getVisitorStats', async (_, startDate: string, endDate: string, groupBy: string) => {
    return getVisitorStats(startDate, endDate, groupBy)
  })

  ipcMain.handle('statistics:getHealthStats', async (_, startDate: string, endDate: string) => {
    return getHealthStats(startDate, endDate)
  })

  ipcMain.handle('statistics:getDeviceStats', async (_, startDate: string, endDate: string) => {
    return getDeviceStats(startDate, endDate)
  })

  ipcMain.handle('statistics:getHeatmapData', async (_, date: string) => {
    return getHeatmapData(date)
  })

  ipcMain.handle('statistics:generateMonthlyReport', async (_, year: number, month: number) => {
    return generateMonthlyReport(year, month)
  })

  ipcMain.handle('statistics:exportPDF', async (_, reportId: number) => {
    return exportPDF(reportId)
  })

  ipcMain.handle('statistics:getReports', async () => {
    return getReports()
  })

  ipcMain.handle('statistics:getMonthlyComparison', async (_, months?: number) => {
    return getMonthlyComparison(months)
  })

  // 实时数据
  ipcMain.handle('realtime:getVisitorDensity', async () => {
    const now = new Date()
    const currentHour = now.getHours()

    const visitors = await prisma.visitor.findMany({
      where: {
        date: {
          gte: dayjs().startOf('day').toDate(),
          lte: dayjs().endOf('day').toDate()
        },
        hour: currentHour
      }
    })

    const zones = ['热带鱼展区', '鲨鱼池', '企鹅馆', '海豚表演池', '水母宫']
    return zones.map(zone => {
      const record = visitors.find(v => v.zone === zone)
      return {
        zone,
        density: record?.density || 0,
        visitorCount: record?.visitorCount || 0,
        timestamp: now
      }
    })
  })

  ipcMain.handle('realtime:getWaterQualityAll', async () => {
    const pools = await prisma.exhibitPool.findMany({
      where: { status: { in: ['正常展示', '隔离区'] } }
    })

    const result = []
    for (const pool of pools) {
      const latest = await prisma.waterQualityRecord.findFirst({
        where: { poolId: pool.id },
        orderBy: { timestamp: 'desc' }
      })
      if (latest) {
        result.push({
          pool,
          record: latest
        })
      }
    }

    return result
  })
}

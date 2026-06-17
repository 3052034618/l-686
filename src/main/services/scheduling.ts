import { prisma } from './database'
import { showNotification } from '..'
import dayjs from 'dayjs'

const SHIFTS = [
  { type: '早班', start: '08:00', end: '16:00', hours: 8 },
  { type: '中班', start: '12:00', end: '20:00', hours: 8 },
  { type: '晚班', start: '16:00', end: '24:00', hours: 8 },
  { type: '休息', start: null, end: null, hours: 0 }
]

const ZONES = ['热带鱼展区', '鲨鱼池', '企鹅馆', '海豚表演池', '水母宫']

export async function generateSchedule(startDate: string, endDate: string) {
  const start = dayjs(startDate)
  const end = dayjs(endDate)
  const days = end.diff(start, 'day') + 1

  const employees = await prisma.employee.findMany({
    where: { status: '在职' }
  })

  const employeesByDept: Record<string, any[]> = {}
  for (const emp of employees) {
    if (!employeesByDept[emp.department]) {
      employeesByDept[emp.department] = []
    }
    employeesByDept[emp.department].push(emp)
  }

  const existingSchedules = await prisma.workSchedule.findMany({
    where: {
      date: {
        gte: start.toDate(),
        lte: end.toDate()
      }
    }
  })

  const existingScheduleMap = new Map()
  for (const s of existingSchedules) {
    const key = `${s.employeeId}_${dayjs(s.date).format('YYYY-MM-DD')}`
    existingScheduleMap.set(key, s)
  }

  const schedules: any[] = []
  const shiftCount = new Map<number, Record<string, number>>()
  const consecutiveShifts = new Map<number, { type: string; count: number }>()

  for (let i = 0; i < days; i++) {
    const date = start.add(i, 'day')
    const dateStr = date.format('YYYY-MM-DD')
    const isWeekend = date.day() === 0 || date.day() === 6

    for (const emp of employees) {
      const key = `${emp.id}_${dateStr}`
      if (existingScheduleMap.has(key)) {
        schedules.push(existingScheduleMap.get(key))
        continue
      }

      if (!shiftCount.has(emp.id)) {
        shiftCount.set(emp.id, { 早班: 0, 中班: 0, 晚班: 0, 休息: 0 })
      }

      let shiftType = selectShift(emp, i, shiftCount.get(emp.id)!, consecutiveShifts.get(emp.id), isWeekend)

      const count = shiftCount.get(emp.id)!
      count[shiftType]++
      shiftCount.set(emp.id, count)

      const prev = consecutiveShifts.get(emp.id)
      if (prev && prev.type === shiftType) {
        consecutiveShifts.set(emp.id, { type: shiftType, count: prev.count + 1 })
      } else {
        consecutiveShifts.set(emp.id, { type: shiftType, count: 1 })
      }

      const shift = SHIFTS.find(s => s.type === shiftType)!
      const zone = shiftType !== '休息' && (emp.position === '饲养员' || emp.position === '讲解员')
        ? ZONES[Math.floor(Math.random() * ZONES.length)]
        : null

      const schedule = await prisma.workSchedule.create({
        data: {
          employeeId: emp.id,
          date: date.toDate(),
          shiftType,
          startTime: shift.start ? dayjs(`${dateStr} ${shift.start}`).toDate() : null,
          endTime: shift.end ? dayjs(`${dateStr} ${shift.end}`).toDate() : null,
          zone,
          notes: `根据技能等级${emp.skillLevel}和公平轮换规则自动生成`
        }
      })

      schedules.push(schedule)
    }
  }

  return schedules
}

function selectShift(
  emp: any,
  dayIndex: number,
  shiftCount: Record<string, number>,
  consecutive: { type: string; count: number } | undefined,
  isWeekend: boolean
): string {
  const totalDays = dayIndex + 1
  const restDays = shiftCount['休息']
  const restRate = restDays / totalDays

  if (restRate < 0.2 && dayIndex >= 2) {
    return '休息'
  }

  if (consecutive && consecutive.type !== '休息' && consecutive.count >= 3) {
    return '休息'
  }

  if (consecutive && consecutive.type === '休息' && consecutive.count >= 2) {
    const workShifts = ['早班', '中班', '晚班'].filter(s => shiftCount[s] < shiftCount['休息'] * 3)
    if (workShifts.length > 0) {
      return workShifts[Math.floor(Math.random() * workShifts.length)]
    }
  }

  const minShift = Object.entries(shiftCount)
    .filter(([type]) => type !== '休息')
    .sort((a, b) => a[1] - b[1])[0][0]

  if (isWeekend && emp.skillLevel >= 4) {
    const weekendShifts = ['中班', '晚班']
    return weekendShifts[Math.floor(Math.random() * weekendShifts.length)]
  }

  return minShift
}

export async function createShiftChangeRequest(data: any) {
  const request = await prisma.shiftChangeRequest.create({
    data: {
      applicantId: data.applicantId,
      targetEmployeeId: data.targetEmployeeId || null,
      originalDate: new Date(data.originalDate),
      targetDate: new Date(data.targetDate),
      originalShift: data.originalShift,
      targetShift: data.targetShift,
      reason: data.reason,
      status: '待审批'
    }
  })

  showNotification('调班申请', `员工申请调班，等待审批`)
  return request
}

export async function approveShiftChange(id: number, approverId: number, comment?: string) {
  const request = await prisma.shiftChangeRequest.findUnique({
    where: { id },
    include: { applicant: true, targetEmployee: true }
  })

  if (!request) throw new Error('申请不存在')

  const updatedRequest = await prisma.shiftChangeRequest.update({
    where: { id },
    data: {
      status: '已批准',
      approverId,
      approvalAt: new Date(),
      approvalComment: comment
    }
  })

  const applicantSchedule = await prisma.workSchedule.findFirst({
    where: {
      employeeId: request.applicantId,
      date: {
        gte: dayjs(request.originalDate).startOf('day').toDate(),
        lte: dayjs(request.originalDate).endOf('day').toDate()
      }
    }
  })

  if (applicantSchedule) {
    await prisma.workSchedule.update({
      where: { id: applicantSchedule.id },
      data: {
        shiftType: request.targetShift,
        date: request.targetDate
      }
    })
  }

  if (request.targetEmployeeId) {
    const targetSchedule = await prisma.workSchedule.findFirst({
      where: {
        employeeId: request.targetEmployeeId,
        date: {
          gte: dayjs(request.targetDate).startOf('day').toDate(),
          lte: dayjs(request.targetDate).endOf('day').toDate()
        }
      }
    })

    if (targetSchedule) {
      await prisma.workSchedule.update({
        where: { id: targetSchedule.id },
        data: {
          shiftType: request.originalShift,
          date: request.originalDate
        }
      })
    }
  }

  showNotification('调班已批准', `${request.applicant?.name} 的调班申请已批准`)
  return updatedRequest
}

export async function rejectShiftChange(id: number, approverId: number, comment: string) {
  const request = await prisma.shiftChangeRequest.update({
    where: { id },
    data: {
      status: '已拒绝',
      approverId,
      approvalAt: new Date(),
      approvalComment: comment
    },
    include: { applicant: true }
  })

  showNotification('调班已拒绝', `${request.applicant?.name} 的调班申请已拒绝`)
  return request
}

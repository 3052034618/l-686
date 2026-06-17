import { PrismaClient } from '@prisma/client'
import dayjs from 'dayjs'

const prisma = new PrismaClient()

async function main() {
  // 创建展区
  const pools = await prisma.exhibitPool.createMany({
    data: [
      { name: '热带鱼展区', poolNumber: 'P001', capacity: 500, poolType: '淡水', status: '正常展示' },
      { name: '鲨鱼池', poolNumber: 'P002', capacity: 2000, poolType: '海水', status: '正常展示' },
      { name: '企鹅馆', poolNumber: 'P003', capacity: 800, poolType: '特殊展区', status: '正常展示' },
      { name: '海豚表演池', poolNumber: 'P004', capacity: 3000, poolType: '海水', status: '正常展示' },
      { name: '水母宫', poolNumber: 'P005', capacity: 300, poolType: '特殊展区', status: '正常展示' },
      { name: '隔离区A', poolNumber: 'ISO001', capacity: 200, poolType: '隔离区', status: '隔离区' },
      { name: '隔离区B', poolNumber: 'ISO002', capacity: 150, poolType: '隔离区', status: '隔离区' },
    ]
  })

  // 创建动物
  const animals = await prisma.animal.createMany({
    data: [
      { name: '大白', species: '鲨鱼', dietType: '肉食性', healthStatus: '健康', feedingHabits: '{"times": ["09:00", "15:00"], "food": "鲜鱼", "amountPerMeal": 5}', exhibitPoolId: 2 },
      { name: '小灰', species: '海豚', dietType: '肉食性', healthStatus: '健康', feedingHabits: '{"times": ["08:30", "12:30", "16:30"], "food": "鲜鱼", "amountPerMeal": 3}', exhibitPoolId: 4 },
      { name: '企鹅王', species: '帝企鹅', dietType: '肉食性', healthStatus: '健康', feedingHabits: '{"times": ["09:00", "14:00"], "food": "鱼虾", "amountPerMeal": 1.5}', exhibitPoolId: 3 },
      { name: '小蓝', species: '热带鱼', dietType: '杂食性', healthStatus: '健康', feedingHabits: '{"times": ["10:00", "16:00"], "food": "饲料", "amountPerMeal": 0.5}', exhibitPoolId: 1 },
      { name: '晶晶', species: '水母', dietType: '肉食性', healthStatus: '健康', feedingHabits: '{"times": ["11:00", "17:00"], "food": "浮游生物", "amountPerMeal": 0.2}', exhibitPoolId: 5 },
      { name: '欢欢', species: '海豚', dietType: '肉食性', healthStatus: '孕期', feedingHabits: '{"times": ["08:00", "12:00", "16:00"], "food": "优质鲜鱼", "amountPerMeal": 4}', isPregnant: true, exhibitPoolId: 6 },
    ]
  })

  // 创建员工
  const employees = await prisma.employee.createMany({
    data: [
      { name: '张馆长', employeeNo: 'EMP001', position: '馆长', skillLevel: 5, department: '管理层', maxWorkHours: 8, status: '在职' },
      { name: '李饲养员', employeeNo: 'EMP002', position: '饲养员', skillLevel: 4, department: '饲养部', maxWorkHours: 8, status: '在职' },
      { name: '王饲养员', employeeNo: 'EMP003', position: '饲养员', skillLevel: 3, department: '饲养部', maxWorkHours: 8, status: '在职' },
      { name: '赵讲解员', employeeNo: 'EMP004', position: '讲解员', skillLevel: 4, department: '讲解部', maxWorkHours: 8, status: '在职' },
      { name: '钱维修员', employeeNo: 'EMP005', position: '维修员', skillLevel: 5, department: '工程部', maxWorkHours: 8, status: '在职' },
      { name: '孙维修员', employeeNo: 'EMP006', position: '维修员', skillLevel: 3, department: '工程部', maxWorkHours: 8, status: '在职' },
    ]
  })

  // 创建设备
  const devices = await prisma.device.createMany({
    data: [
      { name: '循环过滤系统1号', deviceType: '循环过滤系统', poolId: 2, installDate: dayjs().subtract(1, 'year').toDate(), maintainCycle: 720, status: '正常运行', runHours: 5000, useCount: 1200 },
      { name: '温控设备1号', deviceType: '温控设备', poolId: 3, installDate: dayjs().subtract(2, 'year').toDate(), maintainCycle: 500, status: '正常运行', runHours: 8000, useCount: 2000 },
      { name: '自动投喂机1号', deviceType: '投喂设备', poolId: 1, installDate: dayjs().subtract(6, 'month').toDate(), maintainCycle: 360, status: '正常运行', runHours: 1200, useCount: 360 },
      { name: '水质监测仪1号', deviceType: '监测设备', poolId: 2, installDate: dayjs().subtract(1, 'year').toDate(), maintainCycle: 1000, status: '正常运行', runHours: 6000, useCount: 6000 },
    ]
  })

  // 创建设备备件
  const parts = await prisma.devicePart.createMany({
    data: [
      { name: '过滤棉', partNumber: 'PART001', stock: 50, safetyStock: 20, unit: '块', deviceId: 1 },
      { name: '加热棒', partNumber: 'PART002', stock: 10, safetyStock: 5, unit: '根', deviceId: 2 },
      { name: '电机轴承', partNumber: 'PART003', stock: 8, safetyStock: 4, unit: '套', deviceId: 1 },
      { name: '传感器探头', partNumber: 'PART004', stock: 15, safetyStock: 10, unit: '个', deviceId: 4 },
    ]
  })

  // 创建水质监测记录
  const waterRecords = await prisma.waterQualityRecord.createMany({
    data: Array.from({ length: 24 }, (_, i) => ({
      poolId: 1 + (i % 5),
      temperature: 22 + Math.random() * 6,
      ph: 6.8 + Math.random() * 1.4,
      ammonia: 0.01 + Math.random() * 0.08,
      timestamp: dayjs().subtract(i, 'hour').toDate(),
      isNormal: true,
    }))
  })

  // 创建游客数据
  const visitors = await prisma.visitor.createMany({
    data: Array.from({ length: 7 * 24 }, (_, i) => {
      const dayOffset = Math.floor(i / 24)
      const hour = i % 24
      const isPeak = hour >= 9 && hour <= 17
      return {
        date: dayjs().subtract(dayOffset, 'day').toDate(),
        zone: ['热带鱼展区', '鲨鱼池', '企鹅馆', '海豚表演池', '水母宫'][i % 5],
        hour,
        visitorCount: isPeak ? Math.floor(50 + Math.random() * 150) : Math.floor(5 + Math.random() * 30),
        density: isPeak ? 0.5 + Math.random() * 1.5 : 0.05 + Math.random() * 0.3,
      }
    })
  })

  console.log('Seed data created successfully!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

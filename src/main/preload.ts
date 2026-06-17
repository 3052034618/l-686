import { contextBridge, ipcRenderer } from 'electron'
import type { IpcApi } from '@shared/types'

const api: IpcApi = {
  // 动物档案
  animal: {
    getAll: () => ipcRenderer.invoke('animal:getAll'),
    getById: (id: number) => ipcRenderer.invoke('animal:getById', id),
    create: (data: any) => ipcRenderer.invoke('animal:create', data),
    update: (id: number, data: any) => ipcRenderer.invoke('animal:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('animal:delete', id),
    getHealthRecords: (animalId: number) => ipcRenderer.invoke('animal:getHealthRecords', animalId),
    addHealthRecord: (data: any) => ipcRenderer.invoke('animal:addHealthRecord', data),
  },

  // 展池
  pool: {
    getAll: () => ipcRenderer.invoke('pool:getAll'),
    getById: (id: number) => ipcRenderer.invoke('pool:getById', id),
    create: (data: any) => ipcRenderer.invoke('pool:create', data),
    update: (id: number, data: any) => ipcRenderer.invoke('pool:update', id, data),
    delete: (id: number) => ipcRenderer.invoke('pool:delete', id),
    getAvailable: () => ipcRenderer.invoke('pool:getAvailable'),
    getIsolation: () => ipcRenderer.invoke('pool:getIsolation'),
  },

  // 投喂计划
  feedingPlan: {
    generate: (date: string) => ipcRenderer.invoke('feedingPlan:generate', date),
    getAll: (params?: any) => ipcRenderer.invoke('feedingPlan:getAll', params),
    getById: (id: number) => ipcRenderer.invoke('feedingPlan:getById', id),
    update: (id: number, data: any) => ipcRenderer.invoke('feedingPlan:update', id, data),
    confirm: (id: number, operator: string) => ipcRenderer.invoke('feedingPlan:confirm', id, operator),
    cancel: (id: number, reason: string) => ipcRenderer.invoke('feedingPlan:cancel', id, reason),
  },

  // 展池分配
  poolAssignment: {
    generate: () => ipcRenderer.invoke('poolAssignment:generate'),
    getAll: (params?: any) => ipcRenderer.invoke('poolAssignment:getAll', params),
    getById: (id: number) => ipcRenderer.invoke('poolAssignment:getById', id),
    update: (id: number, data: any) => ipcRenderer.invoke('poolAssignment:update', id, data),
  },

  // 审批
  approval: {
    getAll: (params?: any) => ipcRenderer.invoke('approval:getAll', params),
    getPending: () => ipcRenderer.invoke('approval:getPending'),
    approve: (id: number, approver: string, comment?: string) => ipcRenderer.invoke('approval:approve', id, approver, comment),
    reject: (id: number, approver: string, comment: string) => ipcRenderer.invoke('approval:reject', id, approver, comment),
    requestAdjustment: (id: number, note: string, applicant: string, pendingData?: any) => ipcRenderer.invoke('approval:requestAdjustment', id, note, applicant, pendingData),
  },

  // 水质监测
  waterQuality: {
    getRecords: (poolId?: number, limit?: number) => ipcRenderer.invoke('waterQuality:getRecords', poolId, limit),
    getLatest: (poolId: number) => ipcRenderer.invoke('waterQuality:getLatest', poolId),
    getAlerts: (status?: string) => ipcRenderer.invoke('waterQuality:getAlerts', status),
    acknowledgeAlert: (alertId: number, handler: string) => ipcRenderer.invoke('waterQuality:acknowledgeAlert', alertId, handler),
    handleAlert: (alertId: number, handler: string, note: string) => ipcRenderer.invoke('waterQuality:handleAlert', alertId, handler, note),
    startFiltration: (poolId: number) => ipcRenderer.invoke('waterQuality:startFiltration', poolId),
  },

  // 设备管理
  device: {
    getAll: (params?: any) => ipcRenderer.invoke('device:getAll', params),
    getById: (id: number) => ipcRenderer.invoke('device:getById', id),
    create: (data: any) => ipcRenderer.invoke('device:create', data),
    update: (id: number, data: any) => ipcRenderer.invoke('device:update', id, data),
    getParts: (deviceId: number) => ipcRenderer.invoke('device:getParts', deviceId),
    updatePartStock: (partId: number, stock: number) => ipcRenderer.invoke('device:updatePartStock', partId, stock),
    getLowStockParts: () => ipcRenderer.invoke('device:getLowStockParts'),
  },

  // 维保工单
  maintenanceOrder: {
    generateAuto: () => ipcRenderer.invoke('maintenanceOrder:generateAuto'),
    getAll: (params?: any) => ipcRenderer.invoke('maintenanceOrder:getAll', params),
    getById: (id: number) => ipcRenderer.invoke('maintenanceOrder:getById', id),
    create: (data: any) => ipcRenderer.invoke('maintenanceOrder:create', data),
    update: (id: number, data: any) => ipcRenderer.invoke('maintenanceOrder:update', id, data),
    assign: (id: number, team: string) => ipcRenderer.invoke('maintenanceOrder:assign', id, team),
    complete: (id: number, data: any) => ipcRenderer.invoke('maintenanceOrder:complete', id, data),
  },

  // 员工管理
  employee: {
    getAll: (params?: any) => ipcRenderer.invoke('employee:getAll', params),
    getById: (id: number) => ipcRenderer.invoke('employee:getById', id),
    create: (data: any) => ipcRenderer.invoke('employee:create', data),
    update: (id: number, data: any) => ipcRenderer.invoke('employee:update', id, data),
    getByPosition: (position: string) => ipcRenderer.invoke('employee:getByPosition', position),
  },

  // 排班管理
  schedule: {
    generate: (startDate: string, endDate: string) => ipcRenderer.invoke('schedule:generate', startDate, endDate),
    getAll: (params?: any) => ipcRenderer.invoke('schedule:getAll', params),
    getByEmployee: (employeeId: number, startDate?: string, endDate?: string) => ipcRenderer.invoke('schedule:getByEmployee', employeeId, startDate, endDate),
    update: (id: number, data: any) => ipcRenderer.invoke('schedule:update', id, data),
    getShiftChangeRequests: (params?: any) => ipcRenderer.invoke('schedule:getShiftChangeRequests', params),
    createShiftChangeRequest: (data: any) => ipcRenderer.invoke('schedule:createShiftChangeRequest', data),
    approveShiftChange: (id: number, approverId: number, comment?: string) => ipcRenderer.invoke('schedule:approveShiftChange', id, approverId, comment),
    rejectShiftChange: (id: number, approverId: number, comment: string) => ipcRenderer.invoke('schedule:rejectShiftChange', id, approverId, comment),
  },

  // 统计报告
  statistics: {
    getVisitorStats: (startDate: string, endDate: string, groupBy?: string) => ipcRenderer.invoke('statistics:getVisitorStats', startDate, endDate, groupBy),
    getHealthStats: (startDate: string, endDate: string) => ipcRenderer.invoke('statistics:getHealthStats', startDate, endDate),
    getDeviceStats: (startDate: string, endDate: string) => ipcRenderer.invoke('statistics:getDeviceStats', startDate, endDate),
    getHeatmapData: (date: string) => ipcRenderer.invoke('statistics:getHeatmapData', date),
    generateMonthlyReport: (year: number, month: number) => ipcRenderer.invoke('statistics:generateMonthlyReport', year, month),
    exportPDF: (reportId: number) => ipcRenderer.invoke('statistics:exportPDF', reportId),
    getReports: () => ipcRenderer.invoke('statistics:getReports'),
    getMonthlyComparison: (months?: number) => ipcRenderer.invoke('statistics:getMonthlyComparison', months)
  },

  // 实时数据
  realtime: {
    getVisitorDensity: () => ipcRenderer.invoke('realtime:getVisitorDensity'),
    getWaterQualityAll: () => ipcRenderer.invoke('realtime:getWaterQualityAll'),
    onNotification: (callback: (data: any) => void) => {
      ipcRenderer.on('notification', (_, data) => callback(data))
      return () => ipcRenderer.removeAllListeners('notification')
    },
  },
}

contextBridge.exposeInMainWorld('api', api)

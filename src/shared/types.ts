export interface IpcApi {
  animal: AnimalApi
  pool: PoolApi
  feedingPlan: FeedingPlanApi
  poolAssignment: PoolAssignmentApi
  approval: ApprovalApi
  waterQuality: WaterQualityApi
  device: DeviceApi
  maintenanceOrder: MaintenanceOrderApi
  employee: EmployeeApi
  schedule: ScheduleApi
  statistics: StatisticsApi
  realtime: RealtimeApi
}

export interface AnimalApi {
  getAll: () => Promise<any[]>
  getById: (id: number) => Promise<any>
  create: (data: any) => Promise<any>
  update: (id: number, data: any) => Promise<any>
  delete: (id: number) => Promise<boolean>
  getHealthRecords: (animalId: number) => Promise<any[]>
  addHealthRecord: (data: any) => Promise<any>
}

export interface PoolApi {
  getAll: () => Promise<any[]>
  getById: (id: number) => Promise<any>
  create: (data: any) => Promise<any>
  update: (id: number, data: any) => Promise<any>
  delete: (id: number) => Promise<boolean>
  getAvailable: () => Promise<any[]>
  getIsolation: () => Promise<any[]>
}

export interface FeedingPlanApi {
  generate: (date: string) => Promise<any[]>
  getAll: (params?: any) => Promise<any[]>
  getById: (id: number) => Promise<any>
  update: (id: number, data: any) => Promise<any>
  confirm: (id: number, operator: string) => Promise<any>
  cancel: (id: number, reason: string) => Promise<any>
}

export interface PoolAssignmentApi {
  generate: () => Promise<any[]>
  getAll: (params?: any) => Promise<any[]>
  getById: (id: number) => Promise<any>
  update: (id: number, data: any) => Promise<any>
}

export interface ApprovalApi {
  getAll: (params?: any) => Promise<any[]>
  getPending: () => Promise<any[]>
  approve: (id: number, approver: string, comment?: string) => Promise<any>
  reject: (id: number, approver: string, comment: string) => Promise<any>
  requestAdjustment: (id: number, note: string, applicant: string, pendingData?: any) => Promise<any>
}

export interface WaterQualityApi {
  getRecords: (poolId?: number, limit?: number) => Promise<any[]>
  getLatest: (poolId: number) => Promise<any>
  getAlerts: (status?: string) => Promise<any[]>
  acknowledgeAlert: (alertId: number, handler: string) => Promise<any>
  handleAlert: (alertId: number, handler: string, note: string) => Promise<any>
  startFiltration: (poolId: number) => Promise<boolean>
}

export interface DeviceApi {
  getAll: (params?: any) => Promise<any[]>
  getById: (id: number) => Promise<any>
  create: (data: any) => Promise<any>
  update: (id: number, data: any) => Promise<any>
  getParts: (deviceId: number) => Promise<any[]>
  updatePartStock: (partId: number, stock: number) => Promise<any>
  getLowStockParts: () => Promise<any[]>
}

export interface MaintenanceOrderApi {
  generateAuto: () => Promise<any[]>
  getAll: (params?: any) => Promise<any[]>
  getById: (id: number) => Promise<any>
  create: (data: any) => Promise<any>
  update: (id: number, data: any) => Promise<any>
  assign: (id: number, team: string) => Promise<any>
  complete: (id: number, data: any) => Promise<any>
}

export interface EmployeeApi {
  getAll: (params?: any) => Promise<any[]>
  getById: (id: number) => Promise<any>
  create: (data: any) => Promise<any>
  update: (id: number, data: any) => Promise<any>
  getByPosition: (position: string) => Promise<any[]>
}

export interface ScheduleApi {
  generate: (startDate: string, endDate: string) => Promise<any[]>
  getAll: (params?: any) => Promise<any[]>
  getByEmployee: (employeeId: number, startDate?: string, endDate?: string) => Promise<any[]>
  update: (id: number, data: any) => Promise<any>
  getShiftChangeRequests: (params?: any) => Promise<any[]>
  createShiftChangeRequest: (data: any) => Promise<any>
  approveShiftChange: (id: number, approverId: number, comment?: string) => Promise<any>
  rejectShiftChange: (id: number, approverId: number, comment: string) => Promise<any>
}

export interface StatisticsApi {
  getVisitorStats: (startDate: string, endDate: string, groupBy?: string) => Promise<any[]>
  getHealthStats: (startDate: string, endDate: string) => Promise<any>
  getDeviceStats: (startDate: string, endDate: string) => Promise<any>
  getHeatmapData: (date: string) => Promise<any>
  generateMonthlyReport: (year: number, month: number) => Promise<any>
  exportPDF: (reportId: number) => Promise<string>
  getReports: () => Promise<any[]>
  getMonthlyComparison: (months?: number) => Promise<any[]>
}

export interface RealtimeApi {
  getVisitorDensity: () => Promise<any[]>
  getWaterQualityAll: () => Promise<any[]>
  onNotification: (callback: (data: any) => void) => () => void
}

export interface Animal {
  id: number
  name: string
  species: string
  dietType: string
  healthStatus: string
  exhibitPoolId: number | null
  feedingHabits: string
  isPregnant: boolean
  createdAt: string
  updatedAt: string
}

export interface ExhibitPool {
  id: number
  name: string
  poolNumber: string
  capacity: number
  poolType: string
  status: string
  lastCleaned: string | null
  nextCleanTime: string | null
}

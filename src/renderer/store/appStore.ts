import { create } from 'zustand'
import type { IpcApi } from '@shared/types'

declare global {
  interface Window {
    api: IpcApi
  }
}

interface AppState {
  currentUser: any
  notifications: any[]
  pendingApprovals: number
  alerts: any[]
  setCurrentUser: (user: any) => void
  addNotification: (notification: any) => void
  clearNotifications: () => void
  setPendingApprovals: (count: number) => void
  setAlerts: (alerts: any[]) => void
}

export const useAppStore = create<AppState>((set) => ({
  currentUser: {
    id: 1,
    name: '张馆长',
    position: '馆长',
    department: '管理层'
  },
  notifications: [],
  pendingApprovals: 0,
  alerts: [],
  setCurrentUser: (user) => set({ currentUser: user }),
  addNotification: (notification) =>
    set((state) => ({
      notifications: [notification, ...state.notifications].slice(0, 50)
    })),
  clearNotifications: () => set({ notifications: [] }),
  setPendingApprovals: (count) => set({ pendingApprovals: count }),
  setAlerts: (alerts) => set({ alerts })
}))

export const api = window.api

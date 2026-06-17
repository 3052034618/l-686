-- CreateTable
CREATE TABLE "Animal" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "species" TEXT NOT NULL,
    "dietType" TEXT NOT NULL,
    "healthStatus" TEXT NOT NULL,
    "exhibitPoolId" INTEGER,
    "feedingHabits" TEXT NOT NULL,
    "isPregnant" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Animal_exhibitPoolId_fkey" FOREIGN KEY ("exhibitPoolId") REFERENCES "ExhibitPool" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ExhibitPool" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "poolNumber" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,
    "poolType" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "lastCleaned" DATETIME,
    "nextCleanTime" DATETIME
);

-- CreateTable
CREATE TABLE "FeedingPlan" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "animalId" INTEGER NOT NULL,
    "planDate" DATETIME NOT NULL,
    "feedingTime" DATETIME NOT NULL,
    "foodType" TEXT NOT NULL,
    "foodAmount" REAL NOT NULL,
    "status" TEXT NOT NULL,
    "confirmedBy" TEXT,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "FeedingPlan_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "PoolAssignment" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "poolId" INTEGER NOT NULL,
    "animalId" INTEGER NOT NULL,
    "startDate" DATETIME NOT NULL,
    "endDate" DATETIME NOT NULL,
    "status" TEXT NOT NULL,
    "approvalBy" TEXT,
    "approvalAt" DATETIME,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "PoolAssignment_poolId_fkey" FOREIGN KEY ("poolId") REFERENCES "ExhibitPool" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "PoolAssignment_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Approval" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "type" TEXT NOT NULL,
    "relatedId" INTEGER NOT NULL,
    "applicant" TEXT NOT NULL,
    "applicantRole" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "approver" TEXT,
    "approverRole" TEXT,
    "approvalAt" DATETIME,
    "approvalComment" TEXT,
    "adjustmentNote" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "WaterQualityRecord" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "poolId" INTEGER NOT NULL,
    "temperature" REAL NOT NULL,
    "ph" REAL NOT NULL,
    "ammonia" REAL NOT NULL,
    "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isNormal" BOOLEAN NOT NULL,
    "alertLevel" TEXT,
    "processed" BOOLEAN NOT NULL DEFAULT false,
    "processNote" TEXT,
    CONSTRAINT "WaterQualityRecord_poolId_fkey" FOREIGN KEY ("poolId") REFERENCES "ExhibitPool" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "WaterQualityAlert" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "recordId" INTEGER NOT NULL,
    "level" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "acknowledged" BOOLEAN NOT NULL DEFAULT false,
    "handled" BOOLEAN NOT NULL DEFAULT false,
    "handler" TEXT,
    "handleNote" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "WaterQualityAlert_recordId_fkey" FOREIGN KEY ("recordId") REFERENCES "WaterQualityRecord" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Device" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "deviceType" TEXT NOT NULL,
    "poolId" INTEGER,
    "installDate" DATETIME NOT NULL,
    "runHours" REAL NOT NULL DEFAULT 0,
    "useCount" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL,
    "lastMaintainAt" DATETIME,
    "nextMaintainAt" DATETIME,
    "maintainCycle" REAL NOT NULL,
    CONSTRAINT "Device_poolId_fkey" FOREIGN KEY ("poolId") REFERENCES "ExhibitPool" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "DevicePart" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "partNumber" TEXT NOT NULL,
    "stock" INTEGER NOT NULL,
    "safetyStock" INTEGER NOT NULL,
    "unit" TEXT NOT NULL,
    "deviceId" INTEGER NOT NULL,
    CONSTRAINT "DevicePart_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "MaintenanceOrder" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "deviceId" INTEGER NOT NULL,
    "orderType" TEXT NOT NULL,
    "priority" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "assignTeam" TEXT,
    "partsUsed" TEXT,
    "startTime" DATETIME,
    "endTime" DATETIME,
    "cost" REAL NOT NULL DEFAULT 0,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "MaintenanceOrder_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Employee" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "employeeNo" TEXT NOT NULL,
    "position" TEXT NOT NULL,
    "skillLevel" INTEGER NOT NULL,
    "department" TEXT NOT NULL,
    "maxWorkHours" REAL NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "status" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "WorkSchedule" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "employeeId" INTEGER NOT NULL,
    "date" DATETIME NOT NULL,
    "shiftType" TEXT NOT NULL,
    "startTime" DATETIME,
    "endTime" DATETIME,
    "zone" TEXT,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "WorkSchedule_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ShiftChangeRequest" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "applicantId" INTEGER NOT NULL,
    "targetEmployeeId" INTEGER,
    "originalDate" DATETIME NOT NULL,
    "targetDate" DATETIME NOT NULL,
    "originalShift" TEXT NOT NULL,
    "targetShift" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "approverId" INTEGER,
    "approvalAt" DATETIME,
    "approvalComment" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ShiftChangeRequest_applicantId_fkey" FOREIGN KEY ("applicantId") REFERENCES "Employee" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ShiftChangeRequest_targetEmployeeId_fkey" FOREIGN KEY ("targetEmployeeId") REFERENCES "Employee" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "ShiftChangeRequest_approverId_fkey" FOREIGN KEY ("approverId") REFERENCES "Employee" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "HealthRecord" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "animalId" INTEGER NOT NULL,
    "checkDate" DATETIME NOT NULL,
    "weight" REAL,
    "length" REAL,
    "temperature" REAL,
    "symptoms" TEXT,
    "diagnosis" TEXT,
    "treatment" TEXT,
    "veterinarian" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "HealthRecord_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Visitor" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "date" DATETIME NOT NULL,
    "zone" TEXT NOT NULL,
    "hour" INTEGER NOT NULL,
    "visitorCount" INTEGER NOT NULL,
    "density" REAL NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "SystemLog" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "type" TEXT NOT NULL,
    "module" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "operator" TEXT,
    "ip" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "MonthlyReport" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "year" INTEGER NOT NULL,
    "month" INTEGER NOT NULL,
    "content" TEXT NOT NULL,
    "generatedBy" TEXT NOT NULL,
    "filePath" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE UNIQUE INDEX "ExhibitPool_poolNumber_key" ON "ExhibitPool"("poolNumber");

-- CreateIndex
CREATE UNIQUE INDEX "DevicePart_partNumber_key" ON "DevicePart"("partNumber");

-- CreateIndex
CREATE UNIQUE INDEX "Employee_employeeNo_key" ON "Employee"("employeeNo");

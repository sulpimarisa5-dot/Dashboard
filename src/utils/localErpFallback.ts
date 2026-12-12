import type {
  AccessCardRecord,
  ActivityLogRecord,
  AppSettings,
  AssetCategoryRecord,
  AssetMaintenanceRecord,
  AssetRecord,
  AssetTransferRecord,
  AuditRecord,
  CardHistoryRecord,
  DashboardAccessRules,
  DashboardFleetDailyUnitStatus,
  DepartmentRecord,
  DivisionOpsRecord,
  ErpDashboardSummary,
  ErpRole,
  ErpUser,
  FacilityTourRecord,
  FleetOperationalLogRecord,
  GaBudgetRecord,
  GaLicenseRecord,
  HygieneDispenserItemRecord,
  HygieneLogisticsRecord,
  HygieneMonthlyCleaningRecord,
  HygieneRefillLogRecord,
  InspectionRecord,
  LocationRecord,
  MasterItemRecord,
  MonthlyRiskRecord,
  MonthlyWorkProgramRecord,
  MortuaryApdChecklistRecord,
  MortuaryRecord,
  OperationalChecklistMonitorRecord,
  ParkingCardRecord,
  ParkingTransactionRecord,
  ReportHistoryRecord,
  RolePermissionEntry,
  SlaRecord,
  VehicleCardUsageRecord,
  VehicleHygieneLogRecord,
  VehicleMaintenanceRecord,
  VehicleRecord,
  VehicleTaxRecord,
  VehicleUsageRecord,
  VehicleWashScheduleRecord,
} from '../types/erp';
import type { PublicPortalSummary } from '../types/ga';
import { createDefaultDirectSession } from './apiEnv';
import {
  createEmptyDashboardSummary,
  getDefaultDashboardAccessRules,
  getLocalIsoDate,
  normalizeDashboardAccessRules,
} from './erpLogic';
import { FLEET_HYGIENE_UNITS } from './vehicleHygieneTemplates';

const LOCAL_STORAGE_KEY = 'mhkn_ga_local_erp_store_v1';

interface LocalMeetingBooking {
  id: string;
  roomId: string;
  bookingDate: string;
  slotLabel: string;
  title: string;
  organizer: string;
  divisionScope: string;
  notes: string;
}

interface LocalAttachment {
  id: string;
  fileName: string;
  mimeType: string;
  dataBase64: string;
  fileSize: number;
}

interface LocalErpStore {
  departments: DepartmentRecord[];
  locations: LocationRecord[];
  assetCategories: AssetCategoryRecord[];
  masterItems: MasterItemRecord[];
  dashboardAccessRules: DashboardAccessRules;
  settings: AppSettings;
  activityLogs: ActivityLogRecord[];
  facilityTours: FacilityTourRecord[];
  operationalChecklists: OperationalChecklistMonitorRecord[];
  workPrograms: MonthlyWorkProgramRecord[];
  risks: MonthlyRiskRecord[];
  meetingBookings: LocalMeetingBooking[];
  attachments: Record<string, LocalAttachment>;
  mortuary: MortuaryRecord[];
  mortuaryApd: MortuaryApdChecklistRecord[];
  assets: AssetRecord[];
  assetTransfers: AssetTransferRecord[];
  assetMaintenance: AssetMaintenanceRecord[];
  parkingCards: ParkingCardRecord[];
  accessCards: AccessCardRecord[];
  cardHistory: CardHistoryRecord[];
  vehicles: VehicleRecord[];
  vehicleUsage: VehicleUsageRecord[];
  vehicleMaintenance: VehicleMaintenanceRecord[];
  vehicleWash: VehicleWashScheduleRecord[];
  vehicleCardUsage: VehicleCardUsageRecord[];
  vehicleTax: VehicleTaxRecord[];
  parkingRevenue: ParkingTransactionRecord[];
  audits: AuditRecord[];
  sla: SlaRecord[];
  inspections: InspectionRecord[];
  reportHistory: ReportHistoryRecord[];
  users: ErpUser[];
  roles: ErpRole[];
  rolePermissions: Record<string, RolePermissionEntry[]>;
  divisionOps: DivisionOpsRecord[];
  licenses: GaLicenseRecord[];
  budgets: GaBudgetRecord[];
  vehicleHygieneLogs: VehicleHygieneLogRecord[];
  fleetOperationalLogs: FleetOperationalLogRecord[];
  hygieneMonthlyLogs: HygieneMonthlyCleaningRecord[];
  hygieneLogistics: HygieneLogisticsRecord[];
  hygieneMonitoringItems: HygieneDispenserItemRecord[];
  hygieneRefillLogs: HygieneRefillLogRecord[];
  externalWorksheetUrl: string;
  externalWorksheetName: string;
}

const DEFAULT_MEETING_ROOMS = [
  { id: 'room-auditorium', roomCode: 'MR-01', name: 'Auditorium Lantai 9', floor: 'Lantai 9', capacity: 80 },
  { id: 'room-boardroom', roomCode: 'MR-02', name: 'Boardroom Direksi Lt. 8', floor: 'Lantai 8', capacity: 20 },
  { id: 'room-kuningan', roomCode: 'MR-03', name: 'Ruang Rapat Kuningan Lt. 6', floor: 'Lantai 6', capacity: 16 },
  { id: 'room-rasuna', roomCode: 'MR-04', name: 'Ruang Rapat Rasuna Lt. 5', floor: 'Lantai 5', capacity: 12 },
];

const DEFAULT_MEETING_SLOTS = [
  '08:00 - 10:00',
  '10:00 - 12:00',
  '13:00 - 15:00',
  '15:00 - 17:00',
];

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function buildInitialStore(): LocalErpStore {
  const today = getLocalIsoDate();
  const currentMonth = today.slice(0, 7);
  const directSession = createDefaultDirectSession();

  const allFleetUnits = [
    ...FLEET_HYGIENE_UNITS.Mobil,
    ...FLEET_HYGIENE_UNITS.Ambulance,
    ...FLEET_HYGIENE_UNITS.Motor,
  ];

  const vehicles: VehicleRecord[] = allFleetUnits.map((unit, idx) => {
    const parts = unit.brandModel.split(' ');
    return {
      id: `veh-local-${idx + 1}`,
      vehicleCode: unit.barcodeId,
      name: unit.brandModel,
      plateNumber: unit.plateNumber,
      brand: parts[0] || unit.brandModel,
      model: parts.slice(1).join(' ') || unit.brandModel,
      vehicleType: unit.category,
      year: Number(unit.year) || 2024,
      driver: idx % 2 === 0 ? 'Tim Driver GA Shift Pagi' : 'Tim Driver GA Shift Siang',
      departmentId: 'dept-ga',
      departmentName: 'General Affairs',
      fuelType: unit.category === 'Motor' ? 'Pertamax' : 'Dexlite / Pertamax',
      currentOdometer: 18500 + idx * 4200,
      status: 'Available',
      taxDueDate: '2027-06-30',
      serviceDueDate: '2027-02-15',
      insurance: 'Asuransi All Risk Aktif',
      notes: '',
    };
  });

  const roles: ErpRole[] = [
    { id: 'role-super-admin', code: 'SUPER_ADMIN', name: 'Super Admin', description: 'Akses penuh seluruh sistem GA Operations' },
    { id: 'role-admin', code: 'ADMIN', name: 'Admin Bagian', description: 'Pengelolaan operasional dan persetujuan divisi GA' },
    { id: 'role-user', code: 'USER', name: 'Staff / PIC', description: 'Input data operasional harian dan ceklist' },
    { id: 'role-viewer', code: 'VIEWER', name: 'Viewer', description: 'Akses baca laporan dan dashboard monitoring' },
  ];

  return {
    departments: [
      { id: 'dept-ga', code: 'GA', name: 'General Affairs', headName: 'Head of General Affairs' },
      { id: 'dept-fms', code: 'FMS', name: 'Facility Management', headName: 'Head of FMS' },
      { id: 'dept-sec', code: 'SEC', name: 'Security & Safety', headName: 'Koordinator Security' },
      { id: 'dept-hk', code: 'HK', name: 'Housekeeping & Hygiene', headName: 'Koordinator Hygiene' },
      { id: 'dept-igd', code: 'IGD', name: 'IGD & Transport Medis', headName: 'Koordinator IGD' },
    ],
    locations: [
      { id: 'loc-lobby', code: 'LOB-01', name: 'Lobby Utama Gedung', floor: 'Lantai 1', building: 'Gedung Utama' },
      { id: 'loc-igd', code: 'IGD-01', name: 'Area IGD & Ambulance Bay', floor: 'Lantai 1', building: 'Gedung Utama' },
      { id: 'loc-parkir', code: 'PRK-B1', name: 'Basement Parkir B1-B3', floor: 'Basement', building: 'Gedung Utama' },
      { id: 'loc-mortuary', code: 'MRT-B1', name: 'Kamar Jenazah (Mortuary)', floor: 'Basement 1', building: 'Gedung Utama' },
      { id: 'loc-office', code: 'GA-06', name: 'Kantor General Affairs', floor: 'Lantai 6', building: 'Gedung Utama' },
    ],
    assetCategories: [
      { id: 'cat-furniture', code: 'FRN', name: 'Furniture & Interior', description: 'Meja, kursi, lemari operasional' },
      { id: 'cat-elec', code: 'ELK', name: 'Elektronik Non Medis', description: 'TV, dispenser, kulkas, perangkat ruang rapat' },
      { id: 'cat-sec', code: 'SEC', name: 'Perangkat Security & Akses', description: 'CCTV, barrier gate, akses kontrol' },
      { id: 'cat-clean', code: 'CLN', name: 'Peralatan Cleaning & Hygiene', description: 'Scrubber, polisher, peralatan sanitasi' },
    ],
    masterItems: [],
    dashboardAccessRules: getDefaultDashboardAccessRules(),
    settings: {
      companyName: 'Mayapada Hospital Kuningan',
      divisionName: 'Divisi General Affairs (GA Operations)',
      hospitalAddress: 'Jl H. R. Rasuna Said Kav C-18 12940 Karet Kuningan Daerah Khusus Ibukota Jakarta',
      city: 'Jakarta Selatan',
      approvalTitle: 'Head of General Affairs',
      approverName: 'Super Admin GA',
    },
    activityLogs: [
      {
        id: 'log-init-1',
        userId: directSession.user.id,
        userName: directSession.user.name,
        userRole: directSession.user.roleCode,
        moduleKey: 'dashboard',
        action: 'OPEN_DASHBOARD',
        entityType: 'system',
        entityId: 'GA-MHKN',
        details: 'Dashboard Portal GA Operations Mayapada Hospital Kuningan siap digunakan',
        createdAt: new Date().toISOString(),
      },
    ],
    facilityTours: [],
    operationalChecklists: [],
    workPrograms: [],
    risks: [],
    meetingBookings: [],
    attachments: {},
    mortuary: [],
    mortuaryApd: [],
    assets: [],
    assetTransfers: [],
    assetMaintenance: [],
    parkingCards: [],
    accessCards: [],
    cardHistory: [],
    vehicles,
    vehicleUsage: [],
    vehicleMaintenance: [],
    vehicleWash: [],
    vehicleCardUsage: [],
    vehicleTax: [],
    parkingRevenue: [],
    audits: [],
    sla: [],
    inspections: [],
    reportHistory: [],
    users: [directSession.user],
    roles,
    rolePermissions: {
      'role-super-admin': directSession.permissions,
    },
    divisionOps: [],
    licenses: [],
    budgets: [
      {
        id: 'bdg-local-1',
        budgetCode: 'BDG-GA-01',
        divisionName: 'Driver & Transport',
        period: currentMonth,
        category: 'Alokasi Rutin',
        title: 'Operasional Armada & BBM Harian',
        allocatedAmount: 45000000,
        realizedAmount: 28500000,
        requester: 'Koordinator Transport',
        verificationStatus: 'Disetujui',
        notes: 'Anggaran operasional harian kendaraan dan ambulance',
        createdAt: today,
      },
      {
        id: 'bdg-local-2',
        budgetCode: 'BDG-GA-02',
        divisionName: 'Hygiene',
        period: currentMonth,
        category: 'Alokasi Rutin',
        title: 'Consumables Sanitasi & Hygiene',
        allocatedAmount: 38000000,
        realizedAmount: 24200000,
        requester: 'Koordinator Hygiene',
        verificationStatus: 'Disetujui',
        notes: 'Pengadaan sabun, hand sanitizer, tisu, dan pest control',
        createdAt: today,
      },
      {
        id: 'bdg-local-3',
        budgetCode: 'BDG-GA-03',
        divisionName: 'Security',
        period: currentMonth,
        category: 'Pengadaan Sarana',
        title: 'Pemeliharaan Keamanan & CCTV',
        allocatedAmount: 32000000,
        realizedAmount: 19600000,
        requester: 'Koordinator Security',
        verificationStatus: 'Disetujui',
        notes: 'Perawatan sistem pengamanan area rumah sakit',
        createdAt: today,
      },
    ],
    vehicleHygieneLogs: [],
    fleetOperationalLogs: [],
    hygieneMonthlyLogs: [],
    hygieneLogistics: [],
    hygieneMonitoringItems: [],
    hygieneRefillLogs: [],
    externalWorksheetUrl: '',
    externalWorksheetName: 'Worksheet GA Operations MHKN',
  };
}

let cachedStore: LocalErpStore | null = null;

function readStore(): LocalErpStore {
  if (cachedStore) return cachedStore;
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<LocalErpStore>;
        cachedStore = { ...buildInitialStore(), ...parsed };
        return cachedStore;
      }
    } catch {
      // Ignore parse or storage error
    }
  }
  cachedStore = buildInitialStore();
  return cachedStore;
}

function writeStore(store: LocalErpStore): void {
  cachedStore = store;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore quota exceeded
    }
  }
}

export function buildLocalDashboardSummary(meetingDate?: string): ErpDashboardSummary {
  const store = readStore();
  const base = createEmptyDashboardSummary(meetingDate);
  const selectedDate = base.meetingRooms.selectedDate;
  const currentMonth = selectedDate.slice(0, 7);

  const availableVehicles = store.vehicles.filter((v) => v.status === 'Available').length;
  const inUseVehicles = store.vehicles.filter((v) => v.status === 'In Use').length;
  const maintenanceVehicles = store.vehicles.filter((v) => v.status === 'Maintenance').length;
  const totalAssetValue = store.assets.reduce((acc, a) => acc + (Number(a.purchaseValue) || 0), 0);
  const parkingRevenueNet = store.parkingRevenue.reduce((acc, t) => acc + (Number(t.netRevenue) || 0), 0);

  const completedAudits = store.audits.filter((a) => a.status === 'Closed').length;
  const totalAudits = store.audits.length;
  const auditCompletionRate = totalAudits > 0 ? Math.round((completedAudits / totalAudits) * 100) : 100;

  const activeTours = store.facilityTours.filter((t) => t.status !== 'Selesai');
  const completedTours = store.facilityTours.filter((t) => t.status === 'Selesai');

  const todayOpLogs = store.fleetOperationalLogs.filter((l) => l.logDate === selectedDate);
  const fleetUnitsStatus: DashboardFleetDailyUnitStatus[] = store.vehicles.map((v, idx) => {
    const unitLogs = todayOpLogs.filter((l) => l.plateNumber.toUpperCase() === v.plateNumber.toUpperCase());
    const pChecked = unitLogs.some((l) => l.shift === 'P');
    const sChecked = unitLogs.some((l) => l.shift === 'S');
    const mChecked = unitLogs.some((l) => l.shift === 'M');
    const kind: 'mobil' | 'ambulance' | 'motor' =
      v.vehicleType === 'Ambulance'
        ? 'ambulance'
        : v.vehicleType === 'Motor'
          ? 'motor'
          : 'mobil';
    return {
      plateNumber: v.plateNumber,
      vehicleLabel: `${v.name} (${v.year})`,
      kind,
      column: idx % 2 === 0 ? 1 : 2,
      shifts: { P: pChecked, S: sChecked, M: mChecked },
    };
  });

  const pCheckedCount = fleetUnitsStatus.filter((u) => u.shifts.P).length;
  const sCheckedCount = fleetUnitsStatus.filter((u) => u.shifts.S).length;
  const mCheckedCount = fleetUnitsStatus.filter((u) => u.shifts.M).length;
  const pendingVehicleCount = fleetUnitsStatus.filter(
    (u) => !u.shifts.P && !u.shifts.S && !u.shifts.M,
  ).length;

  const dayBookings = store.meetingBookings.filter((b) => b.bookingDate === selectedDate);
  const rooms = DEFAULT_MEETING_ROOMS.map((room) => {
    const slots = DEFAULT_MEETING_SLOTS.map((slotLabel) => {
      const booking = dayBookings.find((b) => b.roomId === room.id && b.slotLabel === slotLabel);
      return {
        slotLabel,
        status: booking ? ('Terpakai' as const) : ('Tersedia' as const),
        bookingId: booking?.id ?? null,
        title: booking?.title ?? '',
        organizer: booking?.organizer ?? '',
        divisionScope: booking?.divisionScope ?? '',
        notes: booking?.notes ?? '',
      };
    });
    const bookings = dayBookings
      .filter((b) => b.roomId === room.id)
      .map((b) => ({
        id: b.id,
        bookingDate: b.bookingDate,
        slotLabel: b.slotLabel,
        title: b.title,
        organizer: b.organizer,
        divisionScope: b.divisionScope,
        notes: b.notes,
      }));
    return {
      id: room.id,
      roomCode: room.roomCode,
      name: room.name,
      floor: room.floor,
      capacity: room.capacity,
      slots,
      bookings,
    };
  });

  const totalSlots = rooms.reduce((acc, r) => acc + r.slots.length, 0);
  const usedSlots = rooms.reduce((acc, r) => acc + r.slots.filter((s) => s.status === 'Terpakai').length, 0);
  const usedRooms = rooms.filter((r) => r.slots.some((s) => s.status === 'Terpakai')).length;

  const totalBudget = store.budgets.reduce((acc, b) => acc + (Number(b.allocatedAmount) || 0), 0);
  const totalActual = store.budgets.reduce((acc, b) => acc + (Number(b.realizedAmount) || 0), 0);
  const divisionBudgetMap = new Map<string, { allocated: number; actual: number }>();
  for (const b of store.budgets) {
    const cur = divisionBudgetMap.get(b.divisionName) ?? { allocated: 0, actual: 0 };
    cur.allocated += Number(b.allocatedAmount) || 0;
    cur.actual += Number(b.realizedAmount) || 0;
    divisionBudgetMap.set(b.divisionName, cur);
  }

  return {
    ...base,
    kpis: {
      ...base.kpis,
      totalAssets: store.assets.length,
      totalAssetValue,
      totalVehicles: store.vehicles.length,
      availableVehicles,
      parkingRevenueNet,
      auditCompletionRate,
      completedAudits,
      totalAudits,
    },
    charts: {
      ...base.charts,
      vehicleStatus: [
        { label: 'Tersedia', count: availableVehicles, color: '#22966B' },
        { label: 'Digunakan', count: inUseVehicles, color: '#1D63B8' },
        { label: 'Perawatan', count: maintenanceVehicles, color: '#D97706' },
      ].filter((x) => x.count > 0),
    },
    vehicles: store.vehicles,
    recentActivities: store.activityLogs.slice(0, 15),
    facilityTours: {
      activeItems: activeTours,
      completedItems: completedTours,
      totalCount: store.facilityTours.length,
      completedCount: completedTours.length,
    },
    operationalChecklistMonitor: {
      items: store.operationalChecklists,
      fleetAlerts: [],
      fleetDailyStatus: {
        date: selectedDate,
        pendingVehicleCount,
        totalVehicles: fleetUnitsStatus.length,
        shifts: {
          P: { checkedCount: pCheckedCount, totalCount: fleetUnitsStatus.length, completed: fleetUnitsStatus.length > 0 && pCheckedCount === fleetUnitsStatus.length },
          S: { checkedCount: sCheckedCount, totalCount: fleetUnitsStatus.length, completed: fleetUnitsStatus.length > 0 && sCheckedCount === fleetUnitsStatus.length },
          M: { checkedCount: mCheckedCount, totalCount: fleetUnitsStatus.length, completed: fleetUnitsStatus.length > 0 && mCheckedCount === fleetUnitsStatus.length },
        },
        units: fleetUnitsStatus,
      },
    },
    workPrograms: {
      ...base.workPrograms,
      currentMonth,
      activeItems: store.workPrograms.filter((w) => w.status !== 'Selesai'),
      completedCount: store.workPrograms.filter((w) => w.status === 'Selesai').length,
      nextMonthItems: [],
    },
    riskRegister: store.risks,
    meetingRooms: {
      selectedDate,
      totalSlots,
      usedSlots,
      availableSlots: totalSlots - usedSlots,
      totalRooms: rooms.length,
      usedRooms,
      availableRooms: rooms.length - usedRooms,
      rooms,
    },
    budgetMonitoring: {
      currentMonth,
      totalBudget,
      totalActual,
      remainingBudget: Math.max(0, totalBudget - totalActual),
      utilizationRate: totalBudget > 0 ? Math.round((totalActual / totalBudget) * 100) : 0,
      divisions: Array.from(divisionBudgetMap.entries()).map(([divisionName, vals]) => ({
        divisionName,
        allocatedAmount: vals.allocated,
        realizedAmount: vals.actual,
        remainingAmount: Math.max(0, vals.allocated - vals.actual),
        utilizationRate: vals.allocated > 0 ? Math.round((vals.actual / vals.allocated) * 100) : 0,
      })),
    },
    dashboardAccessRules: store.dashboardAccessRules,
  };
}

export function getLocalMasterData(): {
  departments: DepartmentRecord[];
  locations: LocationRecord[];
  assetCategories: AssetCategoryRecord[];
  masterItems: MasterItemRecord[];
} {
  const store = readStore();
  return {
    departments: store.departments,
    locations: store.locations,
    assetCategories: store.assetCategories,
    masterItems: store.masterItems,
  };
}

export function getLocalPublicPortalSummary(): PublicPortalSummary {
  const store = readStore();
  const today = getLocalIsoDate();
  return {
    hospitalName: store.settings.companyName,
    address: store.settings.hospitalAddress,
    dateLabel: today,
    weather: {
      lokasi: 'Kuningan, Jakarta Selatan',
      kondisi: 'Cerah Berawan',
      suhuC: 30,
      kelembapan: 68,
      angin: '10 km/j',
      peringatan: 'Kondisi operasional normal.',
    },
    divisions: [
      {
        code: 'GA',
        title: 'General Affairs (GA Operations)',
        subtitle: 'Pengelolaan Armada, Parkir, Aset Non-Medis, Security, Hygiene, Linen & Mortuary',
        kpiLabel: 'Armada Siaga',
        kpiValue: `${store.vehicles.length} Unit`,
        requiresLogin: false,
      },
      {
        code: 'FMS',
        title: 'Facility Management Services',
        subtitle: 'Pemeliharaan utilitas gedung, HVAC, kelistrikan, dan inspeksi teknis berkala',
        kpiLabel: 'Kesiapan Utilitas',
        kpiValue: '98.5%',
        requiresLogin: false,
      },
      {
        code: 'K3L',
        title: 'K3 & Lingkungan Rumah Sakit',
        subtitle: 'Keselamatan kerja, pengelolaan limbah B3 & medis, dan kepatuhan lingkungan',
        kpiLabel: 'Status Kepatuhan',
        kpiValue: 'Aktif',
        requiresLogin: false,
      },
    ],
    jadwalHarian: [
      { waktu: '07:00', unit: 'Driver & Transport', agenda: 'Ceklist Armada & Ambulance Shift Pagi', pic: 'Koordinator Transport' },
      { waktu: '09:00', unit: 'Hygiene & Cleaning', agenda: 'Facility Tour & Audit Kebersihan Area Publik', pic: 'Koordinator Hygiene' },
      { waktu: '14:00', unit: 'Security', agenda: 'Serah Terima Shift & Patroli Zona Kritis', pic: 'Komandan Regu' },
    ],
    pengumuman: [
      {
        id: 'ann-1',
        tanggal: today,
        unit: 'General Affairs',
        judul: 'Portal GA Operations Mayapada Hospital Kuningan',
        ringkasan: 'Seluruh modul monitoring operasional, ceklist armada, dan laporan tersedia langsung melalui dashboard portal.',
      },
    ],
  };
}

function parseBody(options: RequestInit): Record<string, unknown> {
  if (!options.body || typeof options.body !== 'string') return {};
  try {
    return JSON.parse(options.body) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export async function handleLocalErpRequest<T>(
  rawUrl: string,
  options: RequestInit = {},
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const parsedUrl = new URL(rawUrl, 'http://localhost');
  const pathname = parsedUrl.pathname;
  const params = parsedUrl.searchParams;
  const body = parseBody(options);
  const store = readStore();
  const today = getLocalIsoDate();
  const nowIso = new Date().toISOString();

  // Auth endpoints
  if (pathname === '/api/erp/auth/direct-session') {
    return createDefaultDirectSession() as unknown as T;
  }
  if (pathname === '/api/erp/auth/status') {
    return {
      superAdminClaimed: true,
      envAdminConfigured: false,
      hasDbSuperAdmin: true,
      firstManualSuperAdminAvailable: false,
      totalUsers: store.users.length,
    } as unknown as T;
  }
  if (pathname === '/api/erp/auth/departments') {
    return {
      departments: store.departments.map((d) => ({ id: d.id, code: d.code, name: d.name })),
    } as unknown as T;
  }

  // Dashboard
  if (pathname === '/api/erp/dashboard' && method === 'GET') {
    return buildLocalDashboardSummary(params.get('meetingDate') || undefined) as unknown as T;
  }

  // Dashboard access rules
  if (pathname === '/api/erp/dashboard-access-rules') {
    if (method === 'PUT' && body.rules) {
      store.dashboardAccessRules = normalizeDashboardAccessRules(body.rules);
      writeStore(store);
      return { updated: true, rules: store.dashboardAccessRules } as unknown as T;
    }
    return { rules: store.dashboardAccessRules } as unknown as T;
  }

  // Master data
  if (pathname === '/api/erp/master-data' && method === 'GET') {
    return getLocalMasterData() as unknown as T;
  }
  if (pathname === '/api/erp/master-data/departments' && method === 'POST') {
    const rec: DepartmentRecord = {
      id: createId('dept'),
      code: String(body.code || 'UNIT').toUpperCase(),
      name: String(body.name || 'Unit Baru'),
      headName: String(body.headName || ''),
    };
    store.departments.push(rec);
    writeStore(store);
    return rec as unknown as T;
  }
  if (pathname.startsWith('/api/erp/master-data/departments/') && method === 'DELETE') {
    const id = pathname.split('/').pop() || '';
    store.departments = store.departments.filter((d) => d.id !== id);
    writeStore(store);
    return { deleted: true } as unknown as T;
  }
  if (pathname === '/api/erp/master-data/locations' && method === 'POST') {
    const rec: LocationRecord = {
      id: createId('loc'),
      code: String(body.code || 'LOC'),
      name: String(body.name || 'Lokasi Baru'),
      floor: String(body.floor || ''),
      building: String(body.building || 'Gedung Utama'),
    };
    store.locations.push(rec);
    writeStore(store);
    return rec as unknown as T;
  }
  if (pathname === '/api/erp/master-data/asset-categories' && method === 'POST') {
    const rec: AssetCategoryRecord = {
      id: createId('cat'),
      code: String(body.code || 'CAT'),
      name: String(body.name || 'Kategori Baru'),
      description: String(body.description || ''),
    };
    store.assetCategories.push(rec);
    writeStore(store);
    return rec as unknown as T;
  }
  if (pathname === '/api/erp/master-data/items' && method === 'POST') {
    const rec: MasterItemRecord = {
      id: createId('mst'),
      categoryType: (body.categoryType as MasterItemRecord['categoryType']) || 'staff',
      code: String(body.code || 'ITM'),
      name: String(body.name || 'Item Baru'),
      description: String(body.description || ''),
      isActive: true,
    };
    store.masterItems.push(rec);
    writeStore(store);
    return rec as unknown as T;
  }
  if (pathname.startsWith('/api/erp/master-data/items/') && method === 'PATCH') {
    const id = pathname.split('/').pop() || '';
    store.masterItems = store.masterItems.map((m) => (m.id === id ? { ...m, ...body } : m));
    writeStore(store);
    return { updated: true } as unknown as T;
  }
  if (pathname.startsWith('/api/erp/master-data/items/') && method === 'DELETE') {
    const id = pathname.split('/').pop() || '';
    store.masterItems = store.masterItems.filter((m) => m.id !== id);
    writeStore(store);
    return { deleted: true } as unknown as T;
  }

  // Facility tours
  if (pathname === '/api/erp/dashboard/facility-tours' && method === 'POST') {
    const id = createId('ft');
    const tourCode = `FT-${String(store.facilityTours.length + 1).padStart(3, '0')}`;
    const rec: FacilityTourRecord = {
      id,
      tourCode,
      tourDate: today,
      area: String(body.area || ''),
      divisionScope: String(body.divisionScope || 'General Affairs'),
      subDivisionScope: String(body.subDivisionScope || ''),
      responsibleUnit: String(body.responsibleUnit || ''),
      findingTitle: String(body.findingTitle || ''),
      pic: String(body.pic || 'Tim GA'),
      dueDate: String(body.dueDate || today),
      priority: (body.priority as 'Rendah' | 'Sedang' | 'Tinggi') || 'Sedang',
      status: 'Temuan Baru',
      followUpAction: String(body.followUpAction || ''),
      photoAttachmentId: (body.photoAttachmentId as string | null) ?? null,
      photoName: (body.photoName as string | null) ?? null,
      photoAttachments: Array.isArray(body.photoAttachments) ? body.photoAttachments : [],
      signatureData: (body.signatureData as string | null) ?? null,
      completedAt: null,
      updatedAt: nowIso,
    };
    store.facilityTours.unshift(rec);
    writeStore(store);
    return { id, tourCode } as unknown as T;
  }
  if (pathname === '/api/erp/dashboard/facility-tours/history' && method === 'GET') {
    const division = params.get('division');
    const status = params.get('status');
    const items = store.facilityTours.filter((t) => {
      if (division && division !== 'Semua Bagian' && t.divisionScope.toLowerCase() !== division.toLowerCase()) {
        return false;
      }
      if (status === 'Selesai') return t.status === 'Selesai';
      if (status === 'Aktif') return t.status !== 'Selesai';
      return true;
    });
    return { items } as unknown as T;
  }
  if (pathname.startsWith('/api/erp/dashboard/facility-tours/') && method === 'PATCH') {
    const id = pathname.split('/').pop() || '';
    store.facilityTours = store.facilityTours.map((t) =>
      t.id === id
        ? {
            ...t,
            status: (body.status as FacilityTourRecord['status']) || t.status,
            followUpAction: typeof body.followUpAction === 'string' ? body.followUpAction : t.followUpAction,
            dueDate: typeof body.dueDate === 'string' ? body.dueDate : t.dueDate,
            completedAt: body.status === 'Selesai' ? nowIso : t.completedAt,
            updatedAt: nowIso,
          }
        : t,
    );
    writeStore(store);
    return { updated: true } as unknown as T;
  }

  // Operational checklists
  if (pathname === '/api/erp/operational-checklists') {
    if (method === 'GET') {
      const division = params.get('division');
      const cadence = params.get('cadence');
      const items = store.operationalChecklists.filter((it) => {
        if (division && division !== 'Semua Bagian' && it.divisionScope !== division) return false;
        if (cadence && it.cadence !== cadence) return false;
        return true;
      });
      return { items } as unknown as T;
    }
    if (method === 'POST') {
      const id = createId('chk');
      const checklistCode = `CHK-${String(store.operationalChecklists.length + 1).padStart(3, '0')}`;
      const itemsArr = Array.isArray(body.items) ? body.items : [];
      const completedItems = itemsArr.filter((i: { checked?: boolean }) => i?.checked).length;
      const completionRate = itemsArr.length > 0 ? Math.round((completedItems / itemsArr.length) * 100) : 0;
      const status: OperationalChecklistMonitorRecord['status'] =
        itemsArr.length > 0 && completedItems === itemsArr.length
          ? 'Selesai'
          : completedItems > 0
            ? 'Berjalan'
            : 'Belum Mulai';
      const rec: OperationalChecklistMonitorRecord = {
        id,
        checklistCode,
        cadence: (body.cadence as OperationalChecklistMonitorRecord['cadence']) || 'Harian',
        divisionScope: String(body.divisionScope || 'General Affairs'),
        subDivisionScope: String(body.subDivisionScope || ''),
        title: String(body.title || ''),
        pic: String(body.pic || 'Tim GA'),
        dueDate: String(body.dueDate || today),
        totalItems: itemsArr.length,
        completedItems,
        completionRate,
        status,
        items: itemsArr,
      };
      store.operationalChecklists.unshift(rec);
      writeStore(store);
      return { id, checklistCode, status } as unknown as T;
    }
  }
  if (pathname.startsWith('/api/erp/operational-checklists/') && method === 'PATCH') {
    const id = pathname.split('/').pop() || '';
    store.operationalChecklists = store.operationalChecklists.map((it) =>
      it.id === id ? { ...it, ...body } : it,
    );
    writeStore(store);
    return { updated: true } as unknown as T;
  }

  // Work programs
  if (pathname === '/api/erp/dashboard/work-programs' && method === 'POST') {
    const id = createId('wp');
    const programCode = `WP-${String(store.workPrograms.length + 1).padStart(3, '0')}`;
    const rec: MonthlyWorkProgramRecord = {
      id,
      programCode,
      monthPeriod: String(body.monthPeriod || today.slice(0, 7)),
      divisionScope: String(body.divisionScope || 'General Affairs'),
      title: String(body.title || ''),
      pic: String(body.pic || 'Tim GA'),
      targetDate: String(body.targetDate || today),
      progressPct: 0,
      status: 'Belum Mulai',
      notes: String(body.notes || ''),
    };
    store.workPrograms.unshift(rec);
    writeStore(store);
    return { id, programCode } as unknown as T;
  }
  if (pathname.startsWith('/api/erp/dashboard/work-programs/') && method === 'PATCH') {
    const id = pathname.split('/').pop() || '';
    store.workPrograms = store.workPrograms.map((w) =>
      w.id === id
        ? {
            ...w,
            progressPct: typeof body.progressPct === 'number' ? body.progressPct : w.progressPct,
            status: (body.status as MonthlyWorkProgramRecord['status']) || w.status,
            notes: typeof body.notes === 'string' ? body.notes : w.notes,
          }
        : w,
    );
    writeStore(store);
    return { updated: true } as unknown as T;
  }

  // Risks
  if (pathname === '/api/erp/dashboard/risks') {
    if (method === 'GET') {
      const monthPeriod = params.get('monthPeriod') || today.slice(0, 7);
      const risks = store.risks.filter((r) => !monthPeriod || r.monthPeriod === monthPeriod);
      return { monthPeriod, risks } as unknown as T;
    }
    if (method === 'POST') {
      const id = createId('rsk');
      const riskCode = `RSK-${String(store.risks.length + 1).padStart(3, '0')}`;
      const monthPeriod = String(body.monthPeriod || today.slice(0, 7));
      const rec: MonthlyRiskRecord = {
        id,
        riskCode,
        monthPeriod,
        divisionScope: String(body.divisionScope || 'General Affairs'),
        riskTitle: String(body.riskTitle || ''),
        riskLevel: (body.riskLevel as MonthlyRiskRecord['riskLevel']) || 'Sedang',
        impact: String(body.impact || ''),
        mitigationPlan: String(body.mitigationPlan || ''),
        followUp: String(body.followUp || ''),
        mitigationStatus: 'Terbuka',
        pic: String(body.pic || 'Tim GA'),
      };
      store.risks.unshift(rec);
      writeStore(store);
      return { id, riskCode, monthPeriod } as unknown as T;
    }
  }
  if (pathname.startsWith('/api/erp/dashboard/risks/') && method === 'PATCH') {
    const id = pathname.split('/').pop() || '';
    store.risks = store.risks.map((r) =>
      r.id === id ? { ...r, ...body } : r,
    );
    writeStore(store);
    return { updated: true } as unknown as T;
  }

  // Meeting bookings
  if (pathname === '/api/erp/dashboard/meeting-bookings' && method === 'POST') {
    const id = createId('mtg');
    store.meetingBookings.push({
      id,
      roomId: String(body.roomId || DEFAULT_MEETING_ROOMS[0].id),
      bookingDate: String(body.bookingDate || today),
      slotLabel: String(body.slotLabel || DEFAULT_MEETING_SLOTS[0]),
      title: String(body.title || 'Rapat Operasional GA'),
      organizer: String(body.organizer || 'General Affairs'),
      divisionScope: String(body.divisionScope || 'General Affairs'),
      notes: String(body.notes || ''),
    });
    writeStore(store);
    return { id } as unknown as T;
  }
  if (pathname.startsWith('/api/erp/dashboard/meeting-bookings/') && method === 'DELETE') {
    const id = pathname.split('/').pop() || '';
    store.meetingBookings = store.meetingBookings.filter((b) => b.id !== id);
    writeStore(store);
    return { deleted: true } as unknown as T;
  }

  // Attachments
  if (pathname === '/api/erp/attachments' && method === 'POST') {
    const id = createId('att');
    const dataBase64 = String(body.dataBase64 || '');
    const fileName = String(body.fileName || 'lampiran.png');
    const mimeType = String(body.mimeType || 'image/png');
    store.attachments[id] = { id, fileName, mimeType, dataBase64, fileSize: dataBase64.length };
    writeStore(store);
    return { id, fileName, fileSize: dataBase64.length } as unknown as T;
  }
  if (pathname.startsWith('/api/erp/attachments/') && method === 'GET') {
    const id = pathname.split('/').pop() || '';
    const att = store.attachments[id];
    return (
      att ?? { id, fileName: 'lampiran.png', mimeType: 'image/png', dataBase64: '' }
    ) as unknown as T;
  }

  // Mortuary
  if (pathname === '/api/erp/mortuary') {
    if (method === 'GET') return { records: store.mortuary } as unknown as T;
    if (method === 'POST') {
      const id = createId('mrt');
      const registrationId = `MRT-${String(store.mortuary.length + 1).padStart(4, '0')}`;
      store.mortuary.unshift({ ...(body as unknown as MortuaryRecord), id, registrationId, createdAt: nowIso });
      writeStore(store);
      return { id, registrationId, isComplete: true, missingFields: [] } as unknown as T;
    }
  }
  if (pathname === '/api/erp/mortuary/apd-checklists') {
    if (method === 'GET') return { records: store.mortuaryApd } as unknown as T;
    if (method === 'POST') {
      const id = createId('apd');
      const checklistCode = `APD-${String(store.mortuaryApd.length + 1).padStart(3, '0')}`;
      store.mortuaryApd.unshift({ ...(body as unknown as MortuaryApdChecklistRecord), id, checklistCode, createdAt: nowIso });
      writeStore(store);
      return { id, checklistCode, score: 100, status: 'Sesuai' } as unknown as T;
    }
  }
  if (pathname.startsWith('/api/erp/mortuary/apd-checklists/')) {
    const id = pathname.split('/').pop() || '';
    if (method === 'PATCH') {
      store.mortuaryApd = store.mortuaryApd.map((r) => (r.id === id ? { ...r, ...body } : r));
      writeStore(store);
      return { updated: true } as unknown as T;
    }
    if (method === 'DELETE') {
      store.mortuaryApd = store.mortuaryApd.filter((r) => r.id !== id);
      writeStore(store);
      return { deleted: true } as unknown as T;
    }
  }
  if (pathname.startsWith('/api/erp/mortuary/')) {
    const id = pathname.split('/').pop() || '';
    if (method === 'PATCH') {
      store.mortuary = store.mortuary.map((r) => (r.id === id ? { ...r, ...body } : r));
      writeStore(store);
      return { updated: true, isComplete: true, missingFields: [] } as unknown as T;
    }
    if (method === 'DELETE') {
      store.mortuary = store.mortuary.filter((r) => r.id !== id);
      writeStore(store);
      return { deleted: true } as unknown as T;
    }
  }

  // Assets
  if (pathname === '/api/erp/assets') {
    if (method === 'GET') {
      return {
        assets: store.assets,
        transfers: store.assetTransfers,
        maintenance: store.assetMaintenance,
      } as unknown as T;
    }
    if (method === 'POST') {
      const id = createId('ast');
      const assetCode = `AST-${String(store.assets.length + 1).padStart(4, '0')}`;
      store.assets.unshift({ ...(body as unknown as AssetRecord), id, assetCode, qrCode: assetCode });
      writeStore(store);
      return { id, assetCode, qrCode: assetCode } as unknown as T;
    }
  }
  if (pathname.startsWith('/api/erp/assets/')) {
    const segments = pathname.split('/');
    const id = segments[4] || '';
    const sub = segments[5] || '';
    if (sub === 'transfer' && method === 'POST') {
      const tid = createId('trf');
      store.assetTransfers.unshift({ ...(body as unknown as AssetTransferRecord), id: tid, assetId: id });
      writeStore(store);
      return { id: tid } as unknown as T;
    }
    if (sub === 'maintenance' && method === 'POST') {
      const mid = createId('mnt');
      store.assetMaintenance.unshift({ ...(body as unknown as AssetMaintenanceRecord), id: mid, assetId: id });
      writeStore(store);
      return { id: mid } as unknown as T;
    }
    if (method === 'PATCH') {
      store.assets = store.assets.map((a) => (a.id === id ? { ...a, ...body } : a));
      writeStore(store);
      return { updated: true } as unknown as T;
    }
  }

  // Parking & Access cards
  if (pathname === '/api/erp/parking-cards') {
    if (method === 'GET') {
      return { cards: store.parkingCards, history: store.cardHistory.filter((h) => h.cardKind === 'parking') } as unknown as T;
    }
    if (method === 'POST') {
      const id = createId('pkc');
      const cardNumber = String(body.cardNumber || `PRK-${String(store.parkingCards.length + 1).padStart(4, '0')}`);
      store.parkingCards.unshift({ ...(body as unknown as ParkingCardRecord), id, cardNumber });
      writeStore(store);
      return { id, cardNumber } as unknown as T;
    }
  }
  if (pathname.startsWith('/api/erp/parking-cards/') && method === 'POST') {
    return { updated: true } as unknown as T;
  }
  if (pathname === '/api/erp/access-cards') {
    if (method === 'GET') {
      return { cards: store.accessCards, history: store.cardHistory.filter((h) => h.cardKind === 'access') } as unknown as T;
    }
    if (method === 'POST') {
      const id = createId('acc');
      const cardNumber = String(body.cardNumber || `ACC-${String(store.accessCards.length + 1).padStart(4, '0')}`);
      store.accessCards.unshift({ ...(body as unknown as AccessCardRecord), id, cardNumber });
      writeStore(store);
      return { id, cardNumber } as unknown as T;
    }
  }
  if (pathname.startsWith('/api/erp/access-cards/') && method === 'POST') {
    return { updated: true } as unknown as T;
  }

  // Fleet
  if (pathname === '/api/erp/fleet' && method === 'GET') {
    return { vehicles: store.vehicles, usage: store.vehicleUsage } as unknown as T;
  }
  if (pathname.startsWith('/api/erp/fleet/vehicles/') && method === 'PATCH') {
    const id = pathname.split('/').pop() || '';
    store.vehicles = store.vehicles.map((v) => (v.id === id ? { ...v, ...body } : v));
    writeStore(store);
    return { updated: true } as unknown as T;
  }
  if (pathname === '/api/erp/fleet/usage' && method === 'POST') {
    const id = createId('use');
    const usageCode = `USG-${String(store.vehicleUsage.length + 1).padStart(3, '0')}`;
    const distance = Math.max(0, Number(body.finalOdometer || body.endOdometer || 0) - Number(body.initialOdometer || body.startOdometer || 0));
    store.vehicleUsage.unshift({ ...(body as unknown as VehicleUsageRecord), id, usageCode, distance });
    writeStore(store);
    return { id, usageCode, distance } as unknown as T;
  }
  if (pathname.startsWith('/api/erp/fleet/usage/') && method === 'PATCH') {
    const id = pathname.split('/').pop() || '';
    store.vehicleUsage = store.vehicleUsage.map((u) => (u.id === id ? { ...u, ...body } : u));
    writeStore(store);
    return { updated: true } as unknown as T;
  }

  // Vehicle Maintenance, Wash, Card Usage, Tax
  if (pathname === '/api/erp/vehicle-maintenance') {
    if (method === 'GET') return { records: store.vehicleMaintenance } as unknown as T;
    if (method === 'POST') {
      const id = createId('vm');
      const maintenanceCode = `SRV-${String(store.vehicleMaintenance.length + 1).padStart(3, '0')}`;
      store.vehicleMaintenance.unshift({ ...(body as unknown as VehicleMaintenanceRecord), id, maintenanceCode });
      writeStore(store);
      return { id, maintenanceCode } as unknown as T;
    }
  }
  if (pathname.startsWith('/api/erp/vehicle-maintenance/')) {
    const id = pathname.split('/').pop() || '';
    if (method === 'PATCH') {
      store.vehicleMaintenance = store.vehicleMaintenance.map((r) => (r.id === id ? { ...r, ...body } : r));
      writeStore(store);
      return { updated: true } as unknown as T;
    }
    if (method === 'DELETE') {
      store.vehicleMaintenance = store.vehicleMaintenance.filter((r) => r.id !== id);
      writeStore(store);
      return { deleted: true } as unknown as T;
    }
  }
  if (pathname === '/api/erp/vehicle-wash') {
    if (method === 'GET') return { records: store.vehicleWash } as unknown as T;
    if (method === 'POST') {
      const id = createId('vw');
      const washCode = `WSH-${String(store.vehicleWash.length + 1).padStart(3, '0')}`;
      store.vehicleWash.unshift({ ...(body as unknown as VehicleWashScheduleRecord), id, washCode });
      writeStore(store);
      return { id, washCode } as unknown as T;
    }
  }
  if (pathname.startsWith('/api/erp/vehicle-wash/')) {
    const id = pathname.split('/').pop() || '';
    if (method === 'PATCH') {
      store.vehicleWash = store.vehicleWash.map((r) => (r.id === id ? { ...r, ...body } : r));
      writeStore(store);
      return { updated: true } as unknown as T;
    }
    if (method === 'DELETE') {
      store.vehicleWash = store.vehicleWash.filter((r) => r.id !== id);
      writeStore(store);
      return { deleted: true } as unknown as T;
    }
  }
  if (pathname === '/api/erp/vehicle-card-usage') {
    if (method === 'GET') {
      const cardType = params.get('cardType');
      const records = cardType
        ? store.vehicleCardUsage.filter((r) => r.cardType === cardType)
        : store.vehicleCardUsage;
      return { records } as unknown as T;
    }
    if (method === 'POST') {
      const id = createId('vcu');
      const recordCode = `CRD-${String(store.vehicleCardUsage.length + 1).padStart(3, '0')}`;
      store.vehicleCardUsage.unshift({ ...(body as unknown as VehicleCardUsageRecord), id, recordCode });
      writeStore(store);
      return { id, recordCode } as unknown as T;
    }
  }
  if (pathname.startsWith('/api/erp/vehicle-card-usage/')) {
    const id = pathname.split('/').pop() || '';
    if (method === 'PATCH') {
      store.vehicleCardUsage = store.vehicleCardUsage.map((r) => (r.id === id ? { ...r, ...body } : r));
      writeStore(store);
      return { updated: true } as unknown as T;
    }
    if (method === 'DELETE') {
      store.vehicleCardUsage = store.vehicleCardUsage.filter((r) => r.id !== id);
      writeStore(store);
      return { deleted: true } as unknown as T;
    }
  }
  if (pathname === '/api/erp/vehicle-tax') {
    if (method === 'GET') return { records: store.vehicleTax } as unknown as T;
    if (method === 'POST') {
      const id = createId('vtx');
      const taxCode = `TAX-${String(store.vehicleTax.length + 1).padStart(3, '0')}`;
      store.vehicleTax.unshift({ ...(body as unknown as VehicleTaxRecord), id, taxCode });
      writeStore(store);
      return { id, taxCode } as unknown as T;
    }
  }
  if (pathname.startsWith('/api/erp/vehicle-tax/') && method === 'PATCH') {
    const id = pathname.split('/').pop() || '';
    store.vehicleTax = store.vehicleTax.map((r) => (r.id === id ? { ...r, ...body } : r));
    writeStore(store);
    return { updated: true } as unknown as T;
  }

  // Parking Revenue, Audits, SLA, Inspections
  if (pathname === '/api/erp/parking-revenue') {
    if (method === 'GET') return { transactions: store.parkingRevenue } as unknown as T;
    if (method === 'POST') {
      const id = createId('prk');
      const txCode = `PRK-${String(store.parkingRevenue.length + 1).padStart(3, '0')}`;
      const netRevenue = Number(body.netRevenue ?? body.grossRevenue ?? 0);
      store.parkingRevenue.unshift({ ...(body as unknown as ParkingTransactionRecord), id, txCode, netRevenue });
      writeStore(store);
      return { id, txCode, netRevenue } as unknown as T;
    }
  }
  if (pathname.startsWith('/api/erp/parking-revenue/') && method === 'PATCH') {
    const id = pathname.split('/').pop() || '';
    store.parkingRevenue = store.parkingRevenue.map((r) => (r.id === id ? { ...r, ...body } : r));
    writeStore(store);
    return { updated: true } as unknown as T;
  }
  if (pathname === '/api/erp/audits') {
    if (method === 'GET') return { audits: store.audits } as unknown as T;
    if (method === 'POST') {
      const id = createId('aud');
      const auditCode = `AUD-${String(store.audits.length + 1).padStart(3, '0')}`;
      store.audits.unshift({ ...(body as unknown as AuditRecord), id, auditCode });
      writeStore(store);
      return { id, auditCode } as unknown as T;
    }
  }
  if (pathname.startsWith('/api/erp/audits/') && method === 'PATCH') {
    const id = pathname.split('/').pop() || '';
    store.audits = store.audits.map((r) => (r.id === id ? { ...r, ...body } : r));
    writeStore(store);
    return { updated: true } as unknown as T;
  }
  if (pathname === '/api/erp/sla') {
    if (method === 'GET') return { records: store.sla } as unknown as T;
    if (method === 'POST') {
      const id = createId('sla');
      const slaCode = `SLA-${String(store.sla.length + 1).padStart(3, '0')}`;
      store.sla.unshift({ ...(body as unknown as SlaRecord), id, slaCode });
      writeStore(store);
      return { id, slaCode, status: 'Tercapai' } as unknown as T;
    }
  }
  if (pathname.startsWith('/api/erp/sla/') && method === 'PATCH') {
    const id = pathname.split('/').pop() || '';
    store.sla = store.sla.map((r) => (r.id === id ? { ...r, ...body } : r));
    writeStore(store);
    return { updated: true, status: 'Tercapai' } as unknown as T;
  }
  if (pathname === '/api/erp/inspections') {
    if (method === 'GET') return { records: store.inspections } as unknown as T;
    if (method === 'POST') {
      const id = createId('ins');
      const inspectionCode = `INS-${String(store.inspections.length + 1).padStart(3, '0')}`;
      store.inspections.unshift({ ...(body as unknown as InspectionRecord), id, inspectionCode });
      writeStore(store);
      return { id, inspectionCode, score: 100 } as unknown as T;
    }
  }
  if (pathname.startsWith('/api/erp/inspections/') && method === 'PATCH') {
    const id = pathname.split('/').pop() || '';
    store.inspections = store.inspections.map((r) => (r.id === id ? { ...r, ...body } : r));
    writeStore(store);
    return { updated: true } as unknown as T;
  }

  // Reports
  if (pathname === '/api/erp/reports/history' && method === 'GET') {
    return { history: store.reportHistory } as unknown as T;
  }
  if (pathname === '/api/erp/reports/generate' && method === 'POST') {
    const category = String(body.category || 'Asset');
    return {
      reportCode: `RPT-${Date.now().toString(36).toUpperCase()}`,
      category,
      periodType: String(body.periodType || 'Monthly'),
      dateFrom: String(body.dateFrom || today),
      dateTo: String(body.dateTo || today),
      generatedAt: nowIso,
      generatedBy: 'Super Admin GA',
      companyName: store.settings.companyName,
      hospitalAddress: store.settings.hospitalAddress,
      kpis: [
        { label: 'Total Armada', value: `${store.vehicles.length} Unit` },
        { label: 'Total Aset', value: `${store.assets.length} Unit` },
      ],
      chartSeries: [
        { label: 'Armada', value: store.vehicles.length },
        { label: 'Aset', value: store.assets.length },
        { label: 'Facility Tour', value: store.facilityTours.length },
      ],
      columns: ['Kategori', 'Jumlah Data', 'Status'],
      rows: [
        { Kategori: 'Armada Kendaraan', 'Jumlah Data': store.vehicles.length, Status: 'Aktif' },
        { Kategori: 'Aset Non Medis', 'Jumlah Data': store.assets.length, Status: 'Terdata' },
        { Kategori: 'Facility Tour', 'Jumlah Data': store.facilityTours.length, Status: 'Termonitor' },
      ],
      remarks: 'Laporan operasional General Affairs Mayapada Hospital Kuningan.',
      approval: {
        preparedBy: 'Super Admin GA',
        approverTitle: store.settings.approvalTitle,
        approverName: store.settings.approverName,
      },
    } as unknown as T;
  }

  // Users, Roles, Settings, Logs
  if (pathname === '/api/erp/users') {
    if (method === 'GET') return { users: store.users, roles: store.roles } as unknown as T;
    if (method === 'POST') {
      const id = createId('usr');
      const role = store.roles.find((r) => r.id === body.roleId) || store.roles[2];
      store.users.push({
        id,
        name: String(body.name || 'Staff GA'),
        email: String(body.email || `staff.${id}@mayapadahospital.com`),
        employeeId: String(body.employeeId || 'GA-NEW'),
        roleId: role.id,
        roleCode: role.code,
        roleName: role.name,
        departmentId: (body.departmentId as string | null) ?? 'dept-ga',
        departmentName: 'General Affairs',
        divisionScope: String(body.divisionScope || 'Semua Bagian'),
        subDivisionScope: String(body.subDivisionScope || 'Seluruh Sub-Bagian'),
        status: 'Aktif',
        createdAt: nowIso,
      });
      writeStore(store);
      return { id } as unknown as T;
    }
  }
  if (pathname === '/api/erp/users/google-requests' && method === 'GET') {
    return { requests: [] } as unknown as T;
  }
  if (pathname.startsWith('/api/erp/users/') && method === 'PATCH') {
    const id = pathname.split('/').pop() || '';
    store.users = store.users.map((u) => (u.id === id ? { ...u, ...body } : u));
    writeStore(store);
    return { updated: true } as unknown as T;
  }
  if (pathname.startsWith('/api/erp/roles/') && pathname.endsWith('/permissions')) {
    const roleId = pathname.split('/')[4] || 'role-super-admin';
    if (method === 'PUT' && Array.isArray(body.permissions)) {
      store.rolePermissions[roleId] = body.permissions as RolePermissionEntry[];
      writeStore(store);
      return { updated: true, permissions: store.rolePermissions[roleId] } as unknown as T;
    }
    return {
      permissions: store.rolePermissions[roleId] ?? createDefaultDirectSession().permissions,
    } as unknown as T;
  }
  if (pathname === '/api/erp/settings') {
    if (method === 'PATCH') {
      store.settings = { ...store.settings, ...(body as Partial<AppSettings>) };
      writeStore(store);
      return { updated: true } as unknown as T;
    }
    return { settings: store.settings } as unknown as T;
  }
  if (pathname === '/api/erp/activity-logs' && method === 'GET') {
    return { logs: store.activityLogs } as unknown as T;
  }

  // Division Ops, Licenses, Budgets
  if (pathname === '/api/erp/division-ops') {
    if (method === 'GET') {
      const division = params.get('division');
      const subModule = params.get('subModule');
      const records = store.divisionOps.filter((r) => {
        if (division && r.division !== division) return false;
        if (subModule && r.subModule !== subModule) return false;
        return true;
      });
      return { records } as unknown as T;
    }
    if (method === 'POST') {
      const id = createId('ops');
      const recordCode = `OPS-${String(store.divisionOps.length + 1).padStart(3, '0')}`;
      store.divisionOps.unshift({ ...(body as unknown as DivisionOpsRecord), id, recordCode, createdAt: nowIso });
      writeStore(store);
      return { id, recordCode } as unknown as T;
    }
  }
  if (pathname.startsWith('/api/erp/division-ops/')) {
    const id = pathname.split('/').pop() || '';
    if (method === 'PATCH') {
      store.divisionOps = store.divisionOps.map((r) => (r.id === id ? { ...r, ...body } : r));
      writeStore(store);
      return { updated: true } as unknown as T;
    }
    if (method === 'DELETE') {
      store.divisionOps = store.divisionOps.filter((r) => r.id !== id);
      writeStore(store);
      return { deleted: true } as unknown as T;
    }
  }
  if (pathname === '/api/erp/licenses') {
    if (method === 'GET') return { records: store.licenses } as unknown as T;
    if (method === 'POST') {
      const id = createId('lic');
      const licenseCode = `IZN-${String(store.licenses.length + 1).padStart(3, '0')}`;
      store.licenses.unshift({ ...(body as unknown as GaLicenseRecord), id, licenseCode });
      writeStore(store);
      return { id, licenseCode } as unknown as T;
    }
  }
  if (pathname.startsWith('/api/erp/licenses/')) {
    const id = pathname.split('/').pop() || '';
    if (method === 'PATCH') {
      store.licenses = store.licenses.map((r) => (r.id === id ? { ...r, ...body } : r));
      writeStore(store);
      return { updated: true } as unknown as T;
    }
    if (method === 'DELETE') {
      store.licenses = store.licenses.filter((r) => r.id !== id);
      writeStore(store);
      return { deleted: true } as unknown as T;
    }
  }
  if (pathname === '/api/erp/budgets') {
    if (method === 'GET') return { records: store.budgets } as unknown as T;
    if (method === 'POST') {
      const id = createId('bdg');
      const budgetCode = `BDG-${String(store.budgets.length + 1).padStart(3, '0')}`;
      store.budgets.unshift({ ...(body as unknown as GaBudgetRecord), id, budgetCode, createdAt: today });
      writeStore(store);
      return { id, budgetCode } as unknown as T;
    }
  }
  if (pathname.startsWith('/api/erp/budgets/')) {
    const id = pathname.split('/').pop() || '';
    if (method === 'PATCH') {
      store.budgets = store.budgets.map((r) => (r.id === id ? { ...r, ...body } : r));
      writeStore(store);
      return { updated: true } as unknown as T;
    }
    if (method === 'DELETE') {
      store.budgets = store.budgets.filter((r) => r.id !== id);
      writeStore(store);
      return { deleted: true } as unknown as T;
    }
  }

  // Vehicle Hygiene & Fleet Operational Logs
  if (pathname === '/api/erp/vehicle-hygiene') {
    if (method === 'GET') {
      const logDate = params.get('logDate');
      const month = params.get('month');
      const category = params.get('category');
      const plateNumber = params.get('plateNumber');
      const logs = store.vehicleHygieneLogs.filter((l) => {
        if (month && !l.logDate.startsWith(month)) return false;
        if (!month && logDate && l.logDate !== logDate) return false;
        if (category && l.vehicleCategory !== category) return false;
        if (plateNumber && l.plateNumber.toUpperCase() !== plateNumber.toUpperCase()) return false;
        return true;
      });
      return { logs } as unknown as T;
    }
    if (method === 'PUT') {
      const keyMatch = (l: VehicleHygieneLogRecord) =>
        l.logDate === body.logDate &&
        l.plateNumber === body.plateNumber &&
        l.shift === body.shift;
      const existing = store.vehicleHygieneLogs.find(keyMatch);
      const id = existing?.id || createId('vhl');
      const next: VehicleHygieneLogRecord = {
        ...(body as unknown as VehicleHygieneLogRecord),
        id,
        updatedAt: nowIso,
      };
      if (existing) {
        store.vehicleHygieneLogs = store.vehicleHygieneLogs.map((l) => (l.id === id ? next : l));
      } else {
        store.vehicleHygieneLogs.unshift(next);
      }
      writeStore(store);
      return { id, saved: true } as unknown as T;
    }
  }
  if (pathname === '/api/erp/fleet-operational-checklists') {
    if (method === 'GET') {
      const logDate = params.get('logDate');
      const month = params.get('month');
      const category = params.get('category');
      const plateNumber = params.get('plateNumber');
      const logs = store.fleetOperationalLogs.filter((l) => {
        if (month && !l.logDate.startsWith(month)) return false;
        if (!month && logDate && l.logDate !== logDate) return false;
        if (category && l.vehicleCategory !== category) return false;
        if (plateNumber && l.plateNumber.toUpperCase() !== plateNumber.toUpperCase()) return false;
        return true;
      });
      return { logs } as unknown as T;
    }
    if (method === 'PUT') {
      const keyMatch = (l: FleetOperationalLogRecord) =>
        l.logDate === body.logDate &&
        l.plateNumber === body.plateNumber &&
        l.shift === body.shift;
      const existing = store.fleetOperationalLogs.find(keyMatch);
      const id = existing?.id || createId('fol');
      const next: FleetOperationalLogRecord = {
        ...(body as unknown as FleetOperationalLogRecord),
        id,
        updatedAt: nowIso,
      };
      if (existing) {
        store.fleetOperationalLogs = store.fleetOperationalLogs.map((l) => (l.id === id ? next : l));
      } else {
        store.fleetOperationalLogs.unshift(next);
      }
      writeStore(store);
      return { id, saved: true } as unknown as T;
    }
  }

  // Hygiene monthly, logistics, monitoring
  if (pathname === '/api/erp/hygiene-monthly-cleaning') {
    if (method === 'GET') {
      const formType = params.get('formType');
      const logs = formType
        ? store.hygieneMonthlyLogs.filter((l) => l.formType === formType)
        : store.hygieneMonthlyLogs;
      return { logs } as unknown as T;
    }
    if (method === 'POST') {
      const id = createId('hmc');
      store.hygieneMonthlyLogs.unshift({ ...(body as unknown as HygieneMonthlyCleaningRecord), id, createdAt: nowIso });
      writeStore(store);
      return { id } as unknown as T;
    }
  }
  if (pathname.startsWith('/api/erp/hygiene-monthly-cleaning/') && method === 'DELETE') {
    const id = pathname.split('/').pop() || '';
    store.hygieneMonthlyLogs = store.hygieneMonthlyLogs.filter((l) => l.id !== id);
    writeStore(store);
    return { deleted: true } as unknown as T;
  }
  if (pathname === '/api/erp/hygiene-logistics') {
    if (method === 'GET') {
      const sourceGroup = params.get('sourceGroup');
      const records = sourceGroup
        ? store.hygieneLogistics.filter((r) => r.sourceGroup === sourceGroup)
        : store.hygieneLogistics;
      return { records } as unknown as T;
    }
    if (method === 'POST') {
      const id = createId('hlg');
      const recordCode = `LOG-${String(store.hygieneLogistics.length + 1).padStart(3, '0')}`;
      store.hygieneLogistics.unshift({ ...(body as unknown as HygieneLogisticsRecord), id, recordCode, createdAt: nowIso });
      writeStore(store);
      return { id, recordCode } as unknown as T;
    }
  }
  if (pathname.startsWith('/api/erp/hygiene-logistics/')) {
    const id = pathname.split('/').pop() || '';
    if (method === 'PATCH') {
      store.hygieneLogistics = store.hygieneLogistics.map((r) => (r.id === id ? { ...r, ...body } : r));
      writeStore(store);
      return { updated: true } as unknown as T;
    }
    if (method === 'DELETE') {
      store.hygieneLogistics = store.hygieneLogistics.filter((r) => r.id !== id);
      writeStore(store);
      return { deleted: true } as unknown as T;
    }
  }
  if (pathname === '/api/erp/hygiene-monitoring') {
    if (method === 'GET') {
      const category = params.get('category');
      const items = category
        ? store.hygieneMonitoringItems.filter((i) => i.categoryKey === category)
        : store.hygieneMonitoringItems;
      return { items, refillLogs: store.hygieneRefillLogs } as unknown as T;
    }
    if (method === 'POST') {
      const id = createId('hmn');
      const code = `HYG-${String(store.hygieneMonitoringItems.length + 1).padStart(3, '0')}`;
      store.hygieneMonitoringItems.unshift({ ...(body as unknown as HygieneDispenserItemRecord), id, code, updatedAt: nowIso });
      writeStore(store);
      return { id, code } as unknown as T;
    }
  }
  if (pathname.startsWith('/api/erp/hygiene-monitoring/')) {
    const parts = pathname.split('/');
    const id = parts[4] || '';
    if (parts[5] === 'refill' && method === 'POST') {
      let stockQty = 0;
      store.hygieneMonitoringItems = store.hygieneMonitoringItems.map((i) => {
        if (i.id !== id) return i;
        stockQty = (Number(i.stockQty) || 0) + (Number(body.qtyAdded) || 0);
        return { ...i, stockQty, statusIsi: 'Terisi Baik', updatedAt: nowIso };
      });
      writeStore(store);
      return { id, stockQty } as unknown as T;
    }
    if (method === 'PATCH') {
      store.hygieneMonitoringItems = store.hygieneMonitoringItems.map((i) => (i.id === id ? { ...i, ...body, updatedAt: nowIso } : i));
      writeStore(store);
      return { updated: true } as unknown as T;
    }
    if (method === 'DELETE') {
      store.hygieneMonitoringItems = store.hygieneMonitoringItems.filter((i) => i.id !== id);
      writeStore(store);
      return { deleted: true } as unknown as T;
    }
  }

  // Database worksheet overview
  if (pathname === '/api/erp/database-worksheet/overview' && method === 'GET') {
    return {
      databaseName: 'GA Operations Local Workspace',
      engine: 'Browser Local Store',
      externalWorksheetUrl: store.externalWorksheetUrl,
      externalWorksheetName: store.externalWorksheetName,
      tables: [
        { tableName: 'vehicles', label: 'Armada Kendaraan', sheetName: 'Armada', rowCount: store.vehicles.length },
        { tableName: 'budgets', label: 'Anggaran GA', sheetName: 'Budget', rowCount: store.budgets.length },
        { tableName: 'facility_tours', label: 'Facility Tour', sheetName: 'FacilityTour', rowCount: store.facilityTours.length },
        { tableName: 'assets', label: 'Aset Non Medis', sheetName: 'Aset', rowCount: store.assets.length },
      ],
    } as unknown as T;
  }
  if (pathname.startsWith('/api/erp/database-worksheet/table/') && method === 'GET') {
    const tableName = decodeURIComponent(pathname.split('/').pop() || '');
    const map: Record<string, unknown[]> = {
      vehicles: store.vehicles,
      budgets: store.budgets,
      facility_tours: store.facilityTours,
      assets: store.assets,
    };
    const rows = (map[tableName] ?? []) as Array<Record<string, unknown>>;
    const columns = rows.length > 0 ? Object.keys(rows[0]) : ['id'];
    return { tableName, label: tableName, sheetName: tableName, columns, rows } as unknown as T;
  }
  if (pathname === '/api/erp/database-worksheet/export-all' && method === 'GET') {
    return { sheets: [] } as unknown as T;
  }
  if (pathname === '/api/erp/database-worksheet/worksheet-link' && method === 'PUT') {
    store.externalWorksheetUrl = String(body.url || '');
    store.externalWorksheetName = String(body.name || 'Worksheet GA Operations MHKN');
    writeStore(store);
    return {
      updated: true,
      externalWorksheetUrl: store.externalWorksheetUrl,
      externalWorksheetName: store.externalWorksheetName,
    } as unknown as T;
  }

  // Public Vehicle Checklist
  if (pathname === '/api/erp/public/vehicle-checklist' && method === 'GET') {
    const allUnits = [
      ...FLEET_HYGIENE_UNITS.Mobil,
      ...FLEET_HYGIENE_UNITS.Ambulance,
      ...FLEET_HYGIENE_UNITS.Motor,
    ];
    const plate = params.get('plate')?.toUpperCase();
    const barcode = params.get('barcode')?.toUpperCase();
    const selectedUnit =
      allUnits.find((u) => (plate && u.plateNumber.toUpperCase() === plate) || (barcode && u.barcodeId.toUpperCase() === barcode)) ||
      allUnits[0];
    const logDate = params.get('date') || today;
    return {
      logDate,
      selectedUnit,
      units: allUnits,
      recentDates: [logDate],
      operationalLogs: store.fleetOperationalLogs.filter(
        (l) => l.plateNumber.toUpperCase() === selectedUnit.plateNumber.toUpperCase() && l.logDate === logDate,
      ),
      hygieneLogs: store.vehicleHygieneLogs.filter(
        (l) => l.plateNumber.toUpperCase() === selectedUnit.plateNumber.toUpperCase() && l.logDate === logDate,
      ),
      photoPreviews: {},
    } as unknown as T;
  }

  return { updated: true } as unknown as T;
}

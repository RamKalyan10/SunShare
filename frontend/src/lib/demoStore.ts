import type {
  AccountStatus,
  AnomalyResponse,
  AnomalyStatus,
  CommunityInsightResponse,
  CommunityPostRequest,
  CommunityPostResponse,
  CommunityRegistrationRequest,
  CommunityResponse,
  CommunityStatus,
  CommunityUpdateRequest,
  CompleteProfileRequest,
  ConsumptionReadingRequest,
  CreateManagerRequest,
  CreateMemberRequest,
  CsvImportPreviewResponse,
  EmissionReportResponse,
  InstallationRequest,
  InstallationResponse,
  InstallationReviewRequest,
  InstallationStatus,
  InstallationSummaryPoint,
  MemberResponse,
  MonthlyTrendPoint,
  NotificationResponse,
  PageResponse,
  PersonalInsightResponse,
  PostStatus,
  ProductionReadingRequest,
  PublicStatsResponse,
  ReadingResponse,
  ReadingReviewRequest,
  ReadingReviewResponse,
  ReadingStatus,
  ResidenceRequest,
  ResidenceResponse,
  Role,
  UserProfileResponse,
} from '../types/api';
import { buildDeterministicLoginEmail } from './firebase';

const EMISSION_FACTOR = 0.716;

function pageOf<T>(items: T[], page = 0, size = 20): PageResponse<T> {
  const start = page * size;
  const content = items.slice(start, start + size);
  const totalPages = Math.max(1, Math.ceil(items.length / size));
  return {
    content,
    totalElements: items.length,
    totalPages,
    size,
    number: page,
    first: page === 0,
    last: page >= totalPages - 1,
    empty: content.length === 0,
  };
}

interface DemoDb {
  communities: CommunityResponse[];
  residences: ResidenceResponse[];
  users: (UserProfileResponse & { passwordHint: string })[];
  installations: InstallationResponse[];
  readings: ReadingResponse[];
  reviews: Record<number, ReadingReviewResponse[]>;
  anomalies: AnomalyResponse[];
  posts: CommunityPostResponse[];
  notifications: NotificationResponse[];
}

function createInitialDb(): DemoDb {
  const communities: CommunityResponse[] = [
    {
      id: 1,
      name: 'Green Heights',
      address: '42 Outer Ring Road, Bellandur',
      city: 'Bengaluru',
      state: 'Karnataka',
      contactNumber: '+91 80 4123 9001',
      contactEmail: 'hello@greenheights.com',
      description: '120-residence solar-first residential enclave sharing rooftop generation metrics.',
      approxResidences: 120,
      numBlocks: 4,
      status: 'ACTIVE',
      createdAt: '2026-01-12T09:00:00',
    },
    {
      id: 2,
      name: 'Solstice Villas',
      address: '18 Jubilee Hills Road',
      city: 'Hyderabad',
      state: 'Telangana',
      contactNumber: '+91 40 2355 8810',
      contactEmail: 'board@solsticevillas.in',
      description: 'Villa microgrid tracking hybrid rooftop arrays and EV load profiles.',
      approxResidences: 64,
      numBlocks: 2,
      status: 'ACTIVE',
      createdAt: '2026-03-04T11:30:00',
    },
    {
      id: 3,
      name: 'Surya Terrace Co-op',
      address: '7 Baner Link Road',
      city: 'Pune',
      state: 'Maharashtra',
      contactNumber: '+91 20 6721 4409',
      contactEmail: 'admin@suryaterrace.org',
      description: 'Pending onboarding verification for shared rooftop solar and net metering.',
      approxResidences: 85,
      numBlocks: 3,
      status: 'PENDING',
      createdAt: '2026-12-10T14:20:00',
    },
  ];

  const residences: ResidenceResponse[] = [
    { id: 1, communityId: 1, blockNumber: 'A', flatNumber: '101', street: 'East Courtyard', status: 'ACTIVE' },
    { id: 2, communityId: 1, blockNumber: 'A', flatNumber: '102', street: 'East Courtyard', status: 'ACTIVE' },
    { id: 3, communityId: 1, blockNumber: 'B', flatNumber: '204', street: 'Solar Walk', status: 'ACTIVE' },
    { id: 4, communityId: 1, blockNumber: 'C', flatNumber: '302', street: 'West Terrace', status: 'ACTIVE' },
  ];

  const users: (UserProfileResponse & { passwordHint: string })[] = [
    {
      id: 1,
      firebaseUid: 'demo-uid-admin',
      name: 'Platform Administrator',
      username: 'admin',
      loginEmail: 'admin@sunshare.com',
      personalEmail: 'platform@sunshare.com',
      phone: '+91 98000 00001',
      role: 'PLATFORM_ADMIN',
      memberType: null,
      accountStatus: 'ACTIVE',
      communityId: null,
      communityName: null,
      residenceId: null,
      blockNumber: null,
      flatNumber: null,
      mustChangePassword: false,
      profileCompleted: true,
      passwordHint: 'Admin@123',
    },
    {
      id: 2,
      firebaseUid: 'demo-uid-manager',
      name: 'Ananya Rao',
      username: 'manager',
      loginEmail: 'manager@greenheights.com',
      personalEmail: 'ananya.rao@greenheights.com',
      phone: '+91 98450 22109',
      role: 'COMMUNITY_MANAGER',
      memberType: null,
      accountStatus: 'ACTIVE',
      communityId: 1,
      communityName: 'Green Heights',
      residenceId: null,
      blockNumber: null,
      flatNumber: null,
      mustChangePassword: false,
      profileCompleted: true,
      passwordHint: 'Manager@123',
    },
    {
      id: 3,
      firebaseUid: 'demo-uid-member-a101',
      name: 'Vikram Nair',
      username: 'A-101',
      loginEmail: 'housea-101@greenheights.com',
      personalEmail: 'vikram.nair@example.com',
      phone: '+91 99001 44520',
      role: 'MEMBER',
      memberType: 'PROSUMER',
      accountStatus: 'ACTIVE',
      communityId: 1,
      communityName: 'Green Heights',
      residenceId: 1,
      blockNumber: 'A',
      flatNumber: '101',
      mustChangePassword: false,
      profileCompleted: true,
      passwordHint: 'Member@123',
    },
    {
      id: 4,
      firebaseUid: 'demo-uid-member-a102',
      name: 'Meera Iyer',
      username: 'A-102',
      loginEmail: 'housea-102@greenheights.com',
      personalEmail: 'meera.iyer@example.com',
      phone: '+91 99001 44521',
      role: 'MEMBER',
      memberType: 'CONSUMER',
      accountStatus: 'ACTIVE',
      communityId: 1,
      communityName: 'Green Heights',
      residenceId: 2,
      blockNumber: 'A',
      flatNumber: '102',
      mustChangePassword: false,
      profileCompleted: true,
      passwordHint: 'Member@123',
    },
    {
      id: 5,
      firebaseUid: 'demo-uid-member-b204',
      name: 'Rohan Deshmukh',
      username: 'B-204',
      loginEmail: 'houseb-204@greenheights.com',
      personalEmail: 'rohan.d@example.com',
      phone: '+91 99001 44522',
      role: 'MEMBER',
      memberType: 'PROSUMER',
      accountStatus: 'ACTIVE',
      communityId: 1,
      communityName: 'Green Heights',
      residenceId: 3,
      blockNumber: 'B',
      flatNumber: '204',
      mustChangePassword: false,
      profileCompleted: true,
      passwordHint: 'Member@123',
    },
  ];

  const installations: InstallationResponse[] = [
    {
      id: 1,
      communityId: 1,
      residenceId: 1,
      blockNumber: 'A',
      flatNumber: '101',
      ownerId: 3,
      ownerName: 'Vikram Nair',
      installationName: 'Block A South Canopy 5kW',
      installationType: 'ROOFTOP_SOLAR',
      capacityKw: 5.0,
      location: 'Block A Roof Terrace',
      commissionedOn: '2025-11-18',
      inverterBrand: 'Enphase',
      inverterModel: 'IQ8M Microinverter',
      status: 'APPROVED',
      reviewRemarks: 'Verified against net-meter commissioning sheet.',
      createdAt: '2026-02-01T10:00:00',
    },
    {
      id: 2,
      communityId: 1,
      residenceId: 3,
      blockNumber: 'B',
      flatNumber: '204',
      ownerId: 5,
      ownerName: 'Rohan Deshmukh',
      installationName: 'B-204 Hybrid Array',
      installationType: 'HYBRID',
      capacityKw: 7.5,
      location: 'Block B Pergola',
      commissionedOn: '2026-04-02',
      inverterBrand: 'Fronius',
      inverterModel: 'Primo GEN24 8.0',
      status: 'APPROVED',
      reviewRemarks: 'Commissioning certificate approved.',
      createdAt: '2026-04-05T14:20:00',
    },
    {
      id: 3,
      communityId: 1,
      residenceId: 2,
      blockNumber: 'A',
      flatNumber: '102',
      ownerId: 4,
      ownerName: 'Meera Iyer',
      installationName: 'A-102 Shared Solar Allocation',
      installationType: 'SHARED_SOLAR',
      capacityKw: 3.2,
      location: 'Block A Common Roof Bay 3',
      commissionedOn: '2026-12-01',
      inverterBrand: 'SolarEdge',
      inverterModel: 'SE3680H',
      status: 'SUBMITTED',
      reviewRemarks: null,
      createdAt: '2026-12-14T09:45:00',
    },
  ];

  const anomalies: AnomalyResponse[] = [
    {
      id: 1,
      readingId: 4,
      anomalyType: 'HISTORICAL_SPIKE',
      severity: 'MEDIUM',
      description: 'Reported consumption 790.00 kWh exceeds 2.5x trailing residence baseline (285.00 kWh).',
      status: 'OPEN',
      detectedAt: '2026-12-15T18:10:00',
      resolvedAt: null,
    },
  ];

  const readings: ReadingResponse[] = [
    {
      id: 1,
      communityId: 1,
      residenceId: 1,
      blockNumber: 'A',
      flatNumber: '101',
      meterId: 101,
      meterIdentifier: 'SOLAR-1-A-101',
      installationId: 1,
      installationName: 'Block A South Canopy 5kW',
      submittedById: 3,
      submittedByName: 'Vikram Nair',
      readingType: 'PRODUCTION',
      readingMode: 'PERIOD_VALUE',
      periodStart: '2026-10-01',
      periodEnd: '2026-10-31',
      quantityKwh: 612.4,
      calculatedKwh: 612.4,
      effectiveKwh: 612.4,
      correction: false,
      parentReadingId: null,
      status: 'APPROVED',
      evidences: [
        {
          id: 1,
          fileUrl: '/uploads/enphase-oct-2026.png',
          originalFilename: 'enphase-oct-2026.png',
          fileType: 'image/png',
          evidenceType: 'INVERTER_SCREENSHOT',
          uploadedAt: '2026-11-01T08:15:00',
        },
      ],
      anomalies: [],
      createdAt: '2026-11-01T08:15:00',
    },
    {
      id: 2,
      communityId: 1,
      residenceId: 1,
      blockNumber: 'A',
      flatNumber: '101',
      meterId: 1,
      meterIdentifier: 'GRID-A-101',
      installationId: null,
      installationName: null,
      submittedById: 3,
      submittedByName: 'Vikram Nair',
      readingType: 'CONSUMPTION',
      readingMode: 'PERIOD_VALUE',
      periodStart: '2026-11-01',
      periodEnd: '2026-11-30',
      quantityKwh: 342.8,
      calculatedKwh: 342.8,
      effectiveKwh: 342.8,
      correction: false,
      parentReadingId: null,
      status: 'APPROVED',
      evidences: [
        {
          id: 2,
          fileUrl: '/uploads/bescom-nov-2026.pdf',
          originalFilename: 'bescom-nov-2026.pdf',
          fileType: 'application/pdf',
          evidenceType: 'ELECTRICITY_BILL',
          uploadedAt: '2026-12-02T10:20:00',
        },
      ],
      anomalies: [],
      createdAt: '2026-12-02T10:20:00',
    },
    {
      id: 3,
      communityId: 1,
      residenceId: 1,
      blockNumber: 'A',
      flatNumber: '101',
      meterId: 101,
      meterIdentifier: 'SOLAR-1-A-101',
      installationId: 1,
      installationName: 'Block A South Canopy 5kW',
      submittedById: 3,
      submittedByName: 'Vikram Nair',
      readingType: 'PRODUCTION',
      readingMode: 'PERIOD_VALUE',
      periodStart: '2026-11-01',
      periodEnd: '2026-11-30',
      quantityKwh: 584.2,
      calculatedKwh: 584.2,
      effectiveKwh: 584.2,
      correction: false,
      parentReadingId: null,
      status: 'APPROVED',
      evidences: [],
      anomalies: [],
      createdAt: '2026-12-02T10:25:00',
    },
    {
      id: 4,
      communityId: 1,
      residenceId: 2,
      blockNumber: 'A',
      flatNumber: '102',
      meterId: 2,
      meterIdentifier: 'GRID-A-102',
      installationId: null,
      installationName: null,
      submittedById: 4,
      submittedByName: 'Meera Iyer',
      readingType: 'CONSUMPTION',
      readingMode: 'PERIOD_VALUE',
      periodStart: '2026-12-01',
      periodEnd: '2026-12-15',
      quantityKwh: 790.0,
      calculatedKwh: 790.0,
      effectiveKwh: 790.0,
      correction: false,
      parentReadingId: null,
      status: 'PENDING_REVIEW',
      evidences: [
        {
          id: 3,
          fileUrl: '/uploads/meter-a102-dec.jpg',
          originalFilename: 'meter-a102-dec.jpg',
          fileType: 'image/jpeg',
          evidenceType: 'METER_PHOTO',
          uploadedAt: '2026-12-15T18:09:00',
        },
      ],
      anomalies: [anomalies[0]],
      createdAt: '2026-12-15T18:09:00',
    },
    {
      id: 5,
      communityId: 1,
      residenceId: 3,
      blockNumber: 'B',
      flatNumber: '204',
      meterId: 102,
      meterIdentifier: 'SOLAR-2-B-204',
      installationId: 2,
      installationName: 'B-204 Hybrid Array',
      submittedById: 5,
      submittedByName: 'Rohan Deshmukh',
      readingType: 'PRODUCTION',
      readingMode: 'PERIOD_VALUE',
      periodStart: '2026-11-01',
      periodEnd: '2026-11-30',
      quantityKwh: 892.5,
      calculatedKwh: 892.5,
      effectiveKwh: 892.5,
      correction: false,
      parentReadingId: null,
      status: 'APPROVED',
      evidences: [],
      anomalies: [],
      createdAt: '2026-12-01T11:00:00',
    },
  ];

  const reviews: Record<number, ReadingReviewResponse[]> = {
    1: [
      {
        id: 1,
        reviewerId: 2,
        reviewerName: 'Ananya Rao',
        decision: 'APPROVED',
        remarks: 'Matches Enphase monthly export screenshot.',
        reviewedAt: '2026-11-02T09:15:00',
      },
    ],
    2: [
      {
        id: 2,
        reviewerId: 2,
        reviewerName: 'Ananya Rao',
        decision: 'APPROVED',
        remarks: 'Verified against BESCOM bill PDF.',
        reviewedAt: '2026-12-03T11:10:00',
      },
    ],
  };

  const posts: CommunityPostResponse[] = [
    {
      id: 1,
      communityId: 1,
      authorId: 2,
      authorName: 'Ananya Rao',
      title: 'Q4 Block C Group Solar Procurement Window',
      description:
        'Collecting interest from Block C and D residences for bulk microinverter installation discounts before January net-meter inspections.',
      category: 'GROUP_PURCHASE',
      status: 'APPROVED',
      createdAt: '2026-12-08T10:00:00',
    },
    {
      id: 2,
      communityId: 1,
      authorId: 3,
      authorName: 'Vikram Nair',
      title: 'Weekend Inverter Cleaning & Output Tips',
      description:
        'Dust accumulation reduced Block A output by 9% last month. Sharing our low-water morning wash schedule and monitoring checklist.',
      category: 'ENERGY_SAVING',
      status: 'APPROVED',
      createdAt: '2026-12-12T16:40:00',
    },
    {
      id: 3,
      communityId: 1,
      authorId: 4,
      authorName: 'Meera Iyer',
      title: 'Interested in Shared Solar Bay Allocation',
      description:
        'Looking to partner with neighbors in Block A to expand shared bay capacity by 4 kW.',
      category: 'SOLAR_INTEREST',
      status: 'PENDING',
      createdAt: '2026-12-16T09:15:00',
    },
  ];

  const notifications: NotificationResponse[] = [
    {
      id: 1,
      message: 'Reading #4 from Block A-102 triggered a HISTORICAL_SPIKE anomaly.',
      notificationType: 'ANOMALY_DETECTED',
      read: false,
      createdAt: '2026-12-15T18:10:00',
    },
    {
      id: 2,
      message: 'Your November production reading (584.2 kWh) was approved.',
      notificationType: 'READING_APPROVED',
      read: false,
      createdAt: '2026-12-03T11:12:00',
    },
    {
      id: 3,
      message: 'New community announcement: Q4 Block C Group Solar Procurement Window.',
      notificationType: 'COMMUNITY_ANNOUNCEMENT',
      read: true,
      createdAt: '2026-12-08T10:05:00',
    },
  ];

  return {
    communities,
    residences,
    users,
    installations,
    readings,
    reviews,
    anomalies,
    posts,
    notifications,
  };
}

let db: DemoDb = createInitialDb();

export function resetDemoDb() {
  db = createInitialDb();
}

export const demoStore = {
  getPublicStats(): PublicStatsResponse {
    const activeCommunities = db.communities.filter((c) => c.status === 'ACTIVE');
    const approvedInstallations = db.installations.filter((i) => i.status === 'APPROVED');
    const approvedGenerationKwh = db.readings
      .filter((r) => r.status === 'APPROVED' && r.readingType === 'PRODUCTION')
      .reduce((acc, r) => acc + r.effectiveKwh, 0);
    const totalRecordedConsumptionKwh = db.readings
      .filter((r) => r.status === 'APPROVED' && r.readingType === 'CONSUMPTION')
      .reduce((acc, r) => acc + r.effectiveKwh, 0);

    return {
      registeredCommunities: activeCommunities.length,
      participatingResidences: db.residences.length,
      registeredInstallations: approvedInstallations.length,
      approvedGenerationKwh: Number(approvedGenerationKwh.toFixed(2)),
      totalRecordedConsumptionKwh: Number(totalRecordedConsumptionKwh.toFixed(2)),
    };
  },

  getPublicCommunities(): CommunityResponse[] {
    return db.communities
      .filter((c) => c.status === 'ACTIVE')
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name));
  },

  registerCommunity(req: CommunityRegistrationRequest): CommunityResponse {
    const nextId = Math.max(0, ...db.communities.map((c) => c.id)) + 1;
    const created: CommunityResponse = {
      id: nextId,
      name: req.name,
      address: req.address,
      city: req.city,
      state: req.state,
      contactNumber: req.contactNumber,
      contactEmail: req.contactEmail || null,
      description: req.description || null,
      approxResidences: req.approxResidences ?? null,
      numBlocks: req.numBlocks ?? null,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };
    db.communities.unshift(created);
    return created;
  },

  getUserByEmail(loginEmail: string): UserProfileResponse | null {
    const found = db.users.find(
      (u) => u.loginEmail.toLowerCase() === loginEmail.toLowerCase()
    );
    return found ? { ...found } : null;
  },

  getDemoPresetUser(role: Role): UserProfileResponse {
    const found = db.users.find((u) => u.role === role) || db.users[2];
    return { ...found };
  },

  completeProfile(userId: number, req: CompleteProfileRequest): UserProfileResponse {
    const idx = db.users.findIndex((u) => u.id === userId);
    if (idx === -1) throw new Error('User not found');
    const existing = db.users[idx];
    const updated = {
      ...existing,
      name: req.name,
      personalEmail: req.personalEmail,
      phone: req.phone,
      memberType: existing.role === 'MEMBER' && req.memberType ? req.memberType : existing.memberType,
      profileCompleted: true,
    };
    db.users[idx] = updated;
    return { ...updated };
  },

  markPasswordChanged(userId: number) {
    const idx = db.users.findIndex((u) => u.id === userId);
    if (idx !== -1) {
      db.users[idx] = { ...db.users[idx], mustChangePassword: false };
    }
  },

  getPlatformCommunities(status?: CommunityStatus, page = 0, size = 20): PageResponse<CommunityResponse> {
    const filtered = status ? db.communities.filter((c) => c.status === status) : db.communities;
    return pageOf(filtered, page, size);
  },

  approveCommunity(id: number): CommunityResponse {
    return this.updateCommunityStatus(id, 'ACTIVE');
  },

  updateCommunityStatus(id: number, status: CommunityStatus): CommunityResponse {
    const idx = db.communities.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error('Community not found');
    db.communities[idx] = { ...db.communities[idx], status };
    return db.communities[idx];
  },

  createCommunityManager(communityId: number, req: CreateManagerRequest): MemberResponse {
    const community = db.communities.find((c) => c.id === communityId);
    if (!community) throw new Error('Community not found');
    const nextId = Math.max(0, ...db.users.map((u) => u.id)) + 1;
    const tempPass = req.temporaryPassword?.trim() || 'SunMgr@2026';
    const loginEmail = buildDeterministicLoginEmail({
      accountRole: 'COMMUNITY_MANAGER',
      communityName: community.name,
      username: req.username,
    });
    const newUser = {
      id: nextId,
      firebaseUid: `demo-uid-${nextId}`,
      name: req.name,
      username: req.username,
      loginEmail,
      personalEmail: req.email || null,
      phone: req.phone || null,
      role: 'COMMUNITY_MANAGER' as Role,
      memberType: null,
      accountStatus: 'ACTIVE' as AccountStatus,
      communityId: community.id,
      communityName: community.name,
      residenceId: null,
      blockNumber: null,
      flatNumber: null,
      mustChangePassword: true,
      profileCompleted: false,
      passwordHint: tempPass,
    };
    db.users.push(newUser);
    return {
      id: newUser.id,
      firebaseUid: newUser.firebaseUid,
      name: newUser.name,
      username: newUser.username,
      loginEmail: newUser.loginEmail,
      personalEmail: newUser.personalEmail,
      phone: newUser.phone,
      role: newUser.role,
      memberType: newUser.memberType,
      accountStatus: newUser.accountStatus,
      residenceId: null,
      blockNumber: null,
      flatNumber: null,
      mustChangePassword: true,
      temporaryPassword: tempPass,
    };
  },

  getCommunityProfile(communityId: number): CommunityResponse {
    const found = db.communities.find((c) => c.id === communityId);
    if (!found) throw new Error('Community not found');
    return found;
  },

  updateCommunityProfile(communityId: number, req: CommunityUpdateRequest): CommunityResponse {
    const idx = db.communities.findIndex((c) => c.id === communityId);
    if (idx === -1) throw new Error('Community not found');
    db.communities[idx] = {
      ...db.communities[idx],
      ...req,
      contactEmail: req.contactEmail || null,
      description: req.description || null,
      approxResidences: req.approxResidences ?? null,
      numBlocks: req.numBlocks ?? null,
    };
    return db.communities[idx];
  },

  getResidences(communityId: number, page = 0, size = 20): PageResponse<ResidenceResponse> {
    return pageOf(db.residences.filter((r) => r.communityId === communityId), page, size);
  },

  createResidence(communityId: number, req: ResidenceRequest): ResidenceResponse {
    const nextId = Math.max(0, ...db.residences.map((r) => r.id)) + 1;
    const created: ResidenceResponse = {
      id: nextId,
      communityId,
      blockNumber: req.blockNumber,
      flatNumber: req.flatNumber,
      street: req.street || null,
      status: 'ACTIVE',
    };
    db.residences.push(created);
    return created;
  },

  getMembers(communityId: number, page = 0, size = 20): PageResponse<MemberResponse> {
    const list = db.users
      .filter((u) => u.communityId === communityId && u.role === 'MEMBER')
      .map((u) => ({
        id: u.id,
        firebaseUid: u.firebaseUid,
        name: u.name,
        username: u.username,
        loginEmail: u.loginEmail,
        personalEmail: u.personalEmail,
        phone: u.phone,
        role: u.role,
        memberType: u.memberType,
        accountStatus: u.accountStatus,
        residenceId: u.residenceId,
        blockNumber: u.blockNumber,
        flatNumber: u.flatNumber,
        mustChangePassword: u.mustChangePassword,
        temporaryPassword: null,
      }));
    return pageOf(list, page, size);
  },

  createMember(communityId: number, req: CreateMemberRequest): MemberResponse {
    const community = db.communities.find((c) => c.id === communityId);
    const residence = db.residences.find((r) => r.id === req.residenceId);
    if (!community || !residence) throw new Error('Community or residence not found');
    const nextId = Math.max(0, ...db.users.map((u) => u.id)) + 1;
    const username = req.username?.trim() || `${residence.blockNumber}-${residence.flatNumber}`;
    const loginEmail = buildDeterministicLoginEmail({
      accountRole: 'MEMBER',
      communityName: community.name,
      blockNumber: residence.blockNumber,
      flatNumber: residence.flatNumber,
    });
    const tempPass = 'SunMember@2026';
    const user = {
      id: nextId,
      firebaseUid: `demo-uid-${nextId}`,
      name: req.name,
      username,
      loginEmail,
      personalEmail: req.email || null,
      phone: req.phone || null,
      role: 'MEMBER' as Role,
      memberType: req.memberType,
      accountStatus: 'ACTIVE' as AccountStatus,
      communityId,
      communityName: community.name,
      residenceId: residence.id,
      blockNumber: residence.blockNumber,
      flatNumber: residence.flatNumber,
      mustChangePassword: true,
      profileCompleted: false,
      passwordHint: tempPass,
    };
    db.users.push(user);
    return { ...user, temporaryPassword: tempPass };
  },

  resetMemberPassword(memberId: number): MemberResponse {
    const idx = db.users.findIndex((u) => u.id === memberId);
    if (idx === -1) throw new Error('Member not found');
    const tempPass = `Sun#${Math.floor(10000 + Math.random() * 90000)}`;
    db.users[idx] = { ...db.users[idx], mustChangePassword: true, passwordHint: tempPass };
    const u = db.users[idx];
    return {
      id: u.id,
      firebaseUid: u.firebaseUid,
      name: u.name,
      username: u.username,
      loginEmail: u.loginEmail,
      personalEmail: u.personalEmail,
      phone: u.phone,
      role: u.role,
      memberType: u.memberType,
      accountStatus: u.accountStatus,
      residenceId: u.residenceId,
      blockNumber: u.blockNumber,
      flatNumber: u.flatNumber,
      mustChangePassword: true,
      temporaryPassword: tempPass,
    };
  },

  updateMemberStatus(memberId: number, status: AccountStatus): MemberResponse {
    const idx = db.users.findIndex((u) => u.id === memberId);
    if (idx === -1) throw new Error('Member not found');
    db.users[idx] = { ...db.users[idx], accountStatus: status };
    const u = db.users[idx];
    return {
      id: u.id,
      firebaseUid: u.firebaseUid,
      name: u.name,
      username: u.username,
      loginEmail: u.loginEmail,
      personalEmail: u.personalEmail,
      phone: u.phone,
      role: u.role,
      memberType: u.memberType,
      accountStatus: u.accountStatus,
      residenceId: u.residenceId,
      blockNumber: u.blockNumber,
      flatNumber: u.flatNumber,
      mustChangePassword: u.mustChangePassword,
      temporaryPassword: null,
    };
  },

  async importMembersCsv(communityId: number, file: File, commit: boolean): Promise<CsvImportPreviewResponse> {
    const text = await file.text();
    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const community = db.communities.find((c) => c.id === communityId);
    if (!community) throw new Error('Community not found');

    const rows = lines
      .filter((line, idx) => !(idx === 0 && line.toLowerCase().includes('block')))
      .map((line, i) => {
        const [block = '', flat = '', typeRaw = 'CONSUMER'] = line.split(',').map((s) => s.trim());
        const memberType = typeRaw.toUpperCase();
        const valid = Boolean(block && flat && (memberType === 'CONSUMER' || memberType === 'PROSUMER'));
        const generatedUsername = `${block}-${flat}`;
        const loginEmail = buildDeterministicLoginEmail({
          accountRole: 'MEMBER',
          communityName: community.name,
          blockNumber: block,
          flatNumber: flat,
        });
        const tempPass = valid ? 'SunImport@2026' : null;
        if (commit && valid) {
          let res = db.residences.find(
            (r) => r.communityId === communityId && r.blockNumber === block && r.flatNumber === flat
          );
          if (!res) {
            res = this.createResidence(communityId, { blockNumber: block, flatNumber: flat });
          }
          if (!db.users.some((u) => u.loginEmail === loginEmail)) {
            this.createMember(communityId, {
              residenceId: res.id,
              name: `Resident ${generatedUsername}`,
              username: generatedUsername,
              memberType: memberType as 'CONSUMER' | 'PROSUMER',
            });
          }
        }
        return {
          rowNumber: i + 1,
          blockNumber: block,
          flatNumber: flat,
          memberType,
          generatedUsername,
          loginEmail,
          temporaryPassword: tempPass,
          valid,
          errorMessage: valid ? null : 'Expected Block, Flat Number, and CONSUMER or PROSUMER',
        };
      });

    const validRows = rows.filter((r) => r.valid).length;
    return {
      totalRows: rows.length,
      validRows,
      invalidRows: rows.length - validRows,
      committed: commit,
      rows,
    };
  },

  getInstallations(role: Role, communityId: number, status?: InstallationStatus, page = 0, size = 20): PageResponse<InstallationResponse> {
    let list = db.installations.filter((i) => i.communityId === communityId);
    if (role === 'MEMBER') {
      list = list
        .filter((i) => i.status === 'APPROVED')
        .map((i) => ({ ...i, ownerId: null, ownerName: 'Resident', reviewRemarks: null }));
    } else if (status) {
      list = list.filter((i) => i.status === status);
    }
    return pageOf(list, page, size);
  },

  getMyInstallations(userId: number): InstallationResponse[] {
    return db.installations.filter((i) => i.ownerId === userId);
  },

  createInstallation(user: UserProfileResponse, req: InstallationRequest): InstallationResponse {
    const nextId = Math.max(0, ...db.installations.map((i) => i.id)) + 1;
    const created: InstallationResponse = {
      id: nextId,
      communityId: user.communityId || 1,
      residenceId: user.residenceId || 1,
      blockNumber: user.blockNumber || 'A',
      flatNumber: user.flatNumber || '101',
      ownerId: user.id,
      ownerName: user.name,
      installationName: req.installationName,
      installationType: req.installationType,
      capacityKw: req.capacityKw,
      location: req.location || null,
      commissionedOn: req.commissionedOn || null,
      inverterBrand: req.inverterBrand || null,
      inverterModel: req.inverterModel || null,
      status: 'SUBMITTED',
      reviewRemarks: null,
      createdAt: new Date().toISOString(),
    };
    db.installations.unshift(created);
    return created;
  },

  reviewInstallation(id: number, req: InstallationReviewRequest): InstallationResponse {
    const idx = db.installations.findIndex((i) => i.id === id);
    if (idx === -1) throw new Error('Installation not found');
    const updated = {
      ...db.installations[idx],
      status: req.status,
      reviewRemarks: req.remarks || null,
    };
    db.installations[idx] = updated;
    if (req.status === 'APPROVED' && updated.ownerId) {
      const uIdx = db.users.findIndex((u) => u.id === updated.ownerId);
      if (uIdx !== -1) {
        db.users[uIdx] = { ...db.users[uIdx], memberType: 'PROSUMER' };
      }
    }
    return updated;
  },

  getMyReadings(residenceId: number, page = 0, size = 20): PageResponse<ReadingResponse> {
    return pageOf(db.readings.filter((r) => r.residenceId === residenceId), page, size);
  },

  getPendingReadings(communityId: number, page = 0, size = 20): PageResponse<ReadingResponse> {
    return pageOf(
      db.readings.filter((r) => r.communityId === communityId && r.status === 'PENDING_REVIEW'),
      page,
      size
    );
  },

  getCommunityReadings(communityId: number, status?: ReadingStatus, page = 0, size = 20): PageResponse<ReadingResponse> {
    const list = db.readings.filter(
      (r) => r.communityId === communityId && (!status || r.status === status)
    );
    return pageOf(list, page, size);
  },

  submitProductionReading(user: UserProfileResponse, req: ProductionReadingRequest, file?: File | null): ReadingResponse {
    const inst = db.installations.find((i) => i.id === req.installationId);
    const nextId = Math.max(0, ...db.readings.map((r) => r.id)) + 1;
    const reading: ReadingResponse = {
      id: nextId,
      communityId: user.communityId || 1,
      residenceId: user.residenceId || 1,
      blockNumber: user.blockNumber || 'A',
      flatNumber: user.flatNumber || '101',
      meterId: 100 + req.installationId,
      meterIdentifier: `SOLAR-${req.installationId}-${user.blockNumber || 'A'}-${user.flatNumber || '101'}`,
      installationId: req.installationId,
      installationName: inst?.installationName || 'Solar Array',
      submittedById: user.id,
      submittedByName: user.name,
      readingType: 'PRODUCTION',
      readingMode: req.readingMode,
      periodStart: req.periodStart,
      periodEnd: req.periodEnd,
      quantityKwh: req.quantityKwh,
      calculatedKwh: req.quantityKwh,
      effectiveKwh: req.quantityKwh,
      correction: Boolean(req.correction),
      parentReadingId: req.parentReadingId ?? null,
      status: 'PENDING_REVIEW',
      evidences: file
        ? [
            {
              id: nextId * 10,
              fileUrl: `/uploads/${file.name}`,
              originalFilename: file.name,
              fileType: file.type || 'application/octet-stream',
              evidenceType: 'INVERTER_SCREENSHOT',
              uploadedAt: new Date().toISOString(),
            },
          ]
        : [],
      anomalies: [],
      createdAt: new Date().toISOString(),
    };
    db.readings.unshift(reading);
    return reading;
  },

  submitConsumptionReading(user: UserProfileResponse, req: ConsumptionReadingRequest, file?: File | null): ReadingResponse {
    const nextId = Math.max(0, ...db.readings.map((r) => r.id)) + 1;
    const reading: ReadingResponse = {
      id: nextId,
      communityId: user.communityId || 1,
      residenceId: user.residenceId || 1,
      blockNumber: user.blockNumber || 'A',
      flatNumber: user.flatNumber || '101',
      meterId: req.meterId || 1,
      meterIdentifier: `GRID-${user.blockNumber || 'A'}-${user.flatNumber || '101'}`,
      installationId: null,
      installationName: null,
      submittedById: user.id,
      submittedByName: user.name,
      readingType: 'CONSUMPTION',
      readingMode: req.readingMode,
      periodStart: req.periodStart,
      periodEnd: req.periodEnd,
      quantityKwh: req.quantityKwh,
      calculatedKwh: req.quantityKwh,
      effectiveKwh: req.quantityKwh,
      correction: Boolean(req.correction),
      parentReadingId: req.parentReadingId ?? null,
      status: 'PENDING_REVIEW',
      evidences: file
        ? [
            {
              id: nextId * 10,
              fileUrl: `/uploads/${file.name}`,
              originalFilename: file.name,
              fileType: file.type || 'application/octet-stream',
              evidenceType: req.evidenceType || 'ELECTRICITY_BILL',
              uploadedAt: new Date().toISOString(),
            },
          ]
        : [],
      anomalies: [],
      createdAt: new Date().toISOString(),
    };
    db.readings.unshift(reading);
    return reading;
  },

  reviewReading(id: number, reviewer: UserProfileResponse, req: ReadingReviewRequest): ReadingResponse {
    const idx = db.readings.findIndex((r) => r.id === id);
    if (idx === -1) throw new Error('Reading not found');
    db.readings[idx] = { ...db.readings[idx], status: req.decision };
    const existingReviews = db.reviews[id] || [];
    db.reviews[id] = [
      {
        id: Date.now(),
        reviewerId: reviewer.id,
        reviewerName: reviewer.name,
        decision: req.decision,
        remarks: req.remarks || null,
        reviewedAt: new Date().toISOString(),
      },
      ...existingReviews,
    ];
    return db.readings[idx];
  },

  getReadingHistory(id: number): ReadingReviewResponse[] {
    return db.reviews[id] || [];
  },

  getAnomalies(status?: AnomalyStatus, page = 0, size = 20): PageResponse<AnomalyResponse> {
    const list = status ? db.anomalies.filter((a) => a.status === status) : db.anomalies;
    return pageOf(list, page, size);
  },

  updateAnomalyStatus(id: number, status: AnomalyStatus): AnomalyResponse {
    const idx = db.anomalies.findIndex((a) => a.id === id);
    if (idx === -1) throw new Error('Anomaly not found');
    db.anomalies[idx] = {
      ...db.anomalies[idx],
      status,
      resolvedAt: status === 'RESOLVED' || status === 'DISMISSED' ? new Date().toISOString() : null,
    };
    return db.anomalies[idx];
  },

  getPersonalInsights(user: UserProfileResponse): PersonalInsightResponse {
    const mine = db.readings.filter((r) => r.residenceId === (user.residenceId || 1));
    const gen = mine
      .filter((r) => r.status === 'APPROVED' && r.readingType === 'PRODUCTION')
      .reduce((a, b) => a + b.effectiveKwh, 0);
    const cons = mine
      .filter((r) => r.status === 'APPROVED' && r.readingType === 'CONSUMPTION')
      .reduce((a, b) => a + b.effectiveKwh, 0);
    return {
      totalApprovedConsumptionKwh: Number(cons.toFixed(2)),
      totalApprovedGenerationKwh: Number(gen.toFixed(2)),
      estimatedNetEnergyBalanceKwh: Number((gen - cons).toFixed(2)),
      balanceDisclaimer:
        'Estimated balance from approved self-reported readings; not a utility settlement statement.',
      pendingReadingsCount: mine.filter((r) => r.status === 'PENDING_REVIEW').length,
      approvedReadingsCount: mine.filter((r) => r.status === 'APPROVED').length,
      rejectedReadingsCount: mine.filter((r) => r.status === 'REJECTED').length,
      myInstallationsCount: db.installations.filter((i) => i.ownerId === user.id).length,
    };
  },

  getCommunityInsights(communityId: number, from?: string, to?: string): CommunityInsightResponse {
    const community = db.communities.find((c) => c.id === communityId) || db.communities[0];
    const readings = db.readings.filter((r) => {
      if (r.communityId !== community.id) return false;
      if (from && r.periodStart < from) return false;
      if (to && r.periodEnd > to) return false;
      return true;
    });
    const gen = readings
      .filter((r) => r.status === 'APPROVED' && r.readingType === 'PRODUCTION')
      .reduce((a, b) => a + b.effectiveKwh, 0);
    const cons = readings
      .filter((r) => r.status === 'APPROVED' && r.readingType === 'CONSUMPTION')
      .reduce((a, b) => a + b.effectiveKwh, 0);
    const resCount = db.residences.filter((r) => r.communityId === community.id).length;
    const members = db.users.filter((u) => u.communityId === community.id && u.role === 'MEMBER');
    const approvedCount = db.readings.filter(
      (r) => r.communityId === community.id && r.status === 'APPROVED'
    ).length;
    const completeness = resCount > 0 ? Math.min(100, Math.round(((approvedCount * 100) / resCount) * 100) / 100) : 0;
    return {
      communityId: community.id,
      communityName: community.name,
      totalApprovedGenerationKwh: Number(gen.toFixed(2)),
      totalApprovedConsumptionKwh: Number(cons.toFixed(2)),
      estimatedSelfConsumptionKwh: Number(Math.min(gen, cons).toFixed(2)),
      registeredInstallationsCount: db.installations.filter(
        (i) => i.communityId === community.id && i.status === 'APPROVED'
      ).length,
      activeProsumersCount: members.filter((m) => m.memberType === 'PROSUMER').length,
      consumersCount: members.filter((m) => m.memberType === 'CONSUMER').length,
      totalResidencesCount: resCount,
      pendingReadingApprovalsCount: db.readings.filter(
        (r) => r.communityId === community.id && r.status === 'PENDING_REVIEW'
      ).length,
      openAnomaliesCount: db.anomalies.filter((a) => a.status === 'OPEN').length,
      readingCompletenessPercent: completeness,
    };
  },

  getMonthlyTrends(communityId = 1, from?: string, to?: string): MonthlyTrendPoint[] {
    const byMonth = new Map<string, { generationKwh: number; consumptionKwh: number }>();
    for (const r of db.readings) {
      if (r.communityId !== communityId || r.status !== 'APPROVED') continue;
      if (from && r.periodStart < from) continue;
      if (to && r.periodEnd > to) continue;
      const month = r.periodStart.slice(0, 7);
      const entry = byMonth.get(month) || { generationKwh: 0, consumptionKwh: 0 };
      if (r.readingType === 'PRODUCTION') {
        entry.generationKwh = Number((entry.generationKwh + r.effectiveKwh).toFixed(2));
      } else {
        entry.consumptionKwh = Number((entry.consumptionKwh + r.effectiveKwh).toFixed(2));
      }
      byMonth.set(month, entry);
    }
    return Array.from(byMonth.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, v]) => ({ month, ...v }));
  },

  getInstallationSummaries(communityId: number): InstallationSummaryPoint[] {
    return db.installations
      .filter((i) => i.communityId === communityId && i.status === 'APPROVED')
      .map((i) => ({
        installationId: i.id,
        installationName: i.installationName,
        blockNumber: i.blockNumber,
        flatNumber: i.flatNumber,
        capacityKw: i.capacityKw,
        approvedGenerationKwh: db.readings
          .filter((r) => r.installationId === i.id && r.status === 'APPROVED')
          .reduce((a, b) => a + b.effectiveKwh, 0),
      }));
  },

  getCommunityPosts(role: Role, communityId: number, status?: PostStatus, page = 0, size = 20): PageResponse<CommunityPostResponse> {
    let list = db.posts.filter((p) => p.communityId === communityId);
    if (role === 'MEMBER') {
      list = list.filter((p) => p.status === 'APPROVED');
    } else if (status) {
      list = list.filter((p) => p.status === status);
    }
    return pageOf(list, page, size);
  },

  createCommunityPost(user: UserProfileResponse, req: CommunityPostRequest): CommunityPostResponse {
    const nextId = Math.max(0, ...db.posts.map((p) => p.id)) + 1;
    const created: CommunityPostResponse = {
      id: nextId,
      communityId: user.communityId || 1,
      authorId: user.id,
      authorName: user.name,
      title: req.title,
      description: req.description,
      category: req.category,
      status: user.role === 'COMMUNITY_MANAGER' ? 'APPROVED' : 'PENDING',
      createdAt: new Date().toISOString(),
    };
    db.posts.unshift(created);
    return created;
  },

  moderatePost(id: number, status: PostStatus): CommunityPostResponse {
    const idx = db.posts.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('Post not found');
    db.posts[idx] = { ...db.posts[idx], status };
    return db.posts[idx];
  },

  getEmissionReport(communityId: number, from?: string, to?: string): EmissionReportResponse {
    const community = db.communities.find((c) => c.id === communityId) || db.communities[0];
    const insight = this.getCommunityInsights(community.id, from, to);
    const avoided = Number((insight.totalApprovedGenerationKwh * EMISSION_FACTOR).toFixed(2));
    return {
      communityId: community.id,
      communityName: community.name,
      fromDate: from || 'All time',
      toDate: to || 'Present',
      approvedGenerationKwh: insight.totalApprovedGenerationKwh,
      approvedConsumptionKwh: insight.totalApprovedConsumptionKwh,
      emissionFactorKgPerKwh: EMISSION_FACTOR,
      emissionFactorSource: 'CEA v19 (India National Grid)',
      emissionFactorEffectiveFrom: '2024-01-01',
      estimatedAvoidedEmissionsKgCo2: avoided,
      methodologyDisclosure:
        'Avoided emissions are estimated by multiplying approved renewable generation (kWh) by the configured grid emission factor. Figures represent informational estimates, not verified carbon credits.',
    };
  },

  exportEmissionCsv(communityId: number, from?: string, to?: string): Blob {
    const report = this.getEmissionReport(communityId, from, to);
    const csv = [
      'Community,From,To,Approved Generation (kWh),Approved Consumption (kWh),Emission Factor (kg CO2/kWh),Source,Estimated Avoided Emissions (kg CO2)',
      `"${report.communityName}",${report.fromDate},${report.toDate},${report.approvedGenerationKwh},${report.approvedConsumptionKwh},${report.emissionFactorKgPerKwh},"${report.emissionFactorSource}",${report.estimatedAvoidedEmissionsKgCo2}`,
    ].join('\n');
    return new Blob([csv], { type: 'text/csv;charset=utf-8' });
  },

  getNotifications(page = 0, size = 20): PageResponse<NotificationResponse> {
    return pageOf(db.notifications, page, size);
  },

  getUnreadCount(): number {
    return db.notifications.filter((n) => !n.read).length;
  },

  markNotificationRead(id: number) {
    const idx = db.notifications.findIndex((n) => n.id === id);
    if (idx !== -1) {
      db.notifications[idx] = { ...db.notifications[idx], read: true };
    }
  },
};

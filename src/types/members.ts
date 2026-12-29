export interface OrganizationTreeNode {
  id: number;
  role: "leader" | "member";
  name: string;
  email: string;
  teamName: string;
  profileImageUrl?: string | null;
  descendants: OrganizationTreeNode[];
}

export interface HrData {
  id: number;
  memberId: number;
  realName: string;
  birth: string;
  address: string;
  createdAt: string;
  updatedAt: string;
}

export interface HrNote {
  id: number;
  memberId: number;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface TeamChangeLog {
  id: number;
  memberId: number;
  previousTeamName: string | null;
  previousTeamLeaderName: string | null;
  newTeamName: string | null;
  newTeamLeaderName: string | null;
  type: "teamMove" | "teamDelete" | "teamUpdate" | "teamCreate";
  createdAt: string;
}

export type MemberRole = "admin" | "subAdmin" | "leader" | "member";

export interface TeamInfo {
  id: number;
  name: string;
  leaderMemberId: number;
  leaderMemberName: string;
}

export interface MyMember {
  id: number;
  userId: number;
  projectId: number;
  name: string;
  email: string;
  phone: string;
  profileImageUrl: string;
  role: MemberRole;
  /** 외부영업자용 화면 열람 가능 여부 (총관리자·부관리자는 항상 true) */
  canViewFieldSales?: boolean;
  teamInfo: TeamInfo | null;
  organizationTree: OrganizationTreeNode;
  hrData: HrData;
  hrNotes: HrNote[];
  teamChangeLogs: TeamChangeLog[];
  createdAt: string;
  updatedAt: string;
}

export interface MyMemberResponse {
  result: boolean;
  data: MyMember;
}

// Member Detail (similar to MyMember but for any member)
export type MemberDetail = MyMember;

export interface MemberDetailResponse {
  result: boolean;
  data: MemberDetail;
}

// 프로필 업데이트 요청 타입 (기존 값 삭제 시 null 전달로 서버에서 해당 필드 공란 처리)
export interface UpdateProfilePayload {
  name?: string;
  phone?: string | null;
  profileImageUrl?: string | null;
}

export interface UpdateMemberRolePayload {
  memberId: number;
  role: "subAdmin" | "member";
}

export interface UpdateFieldSalesAccessPayload {
  memberId: number;
  canViewFieldSales: boolean;
}

// 프로필 업데이트 응답 타입 (간략한 정보만 반환)
export interface UpdateProfileResponse {
  result: true;
  data: {
    id: number;
    userId: number;
    projectId: number;
    name: string;
    phone: string;
    profileImageUrl: string;
    createdAt: string;
    updatedAt: string;
  };
}

// 멤버 목록 아이템
export interface MemberListItem {
  id: number;
  userId: number;
  projectId: number;
  name: string;
  email?: string; // API 응답에 없을 수 있음
  phone: string | null;
  profileImageUrl: string | null;
  role?: MemberRole; // API 응답에 없을 수 있음
  teamName?: string; // API 응답에 없을 수 있음
  /** 외부영업자용 화면 열람 가능 여부 (총관리자·부관리자는 항상 true) */
  canViewFieldSales?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type MemberListQuery = Record<string, string | number | boolean | null | undefined> & {
  page: number;
  limit: number;
  name?: string;
};

// 멤버 목록 응답
export interface MemberListResponse {
  result: boolean;
  data: {
    members: MemberListItem[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// 멤버 초대 요청
export interface InviteMemberPayload {
  email: string;
  role: "subAdmin" | "member";
}

// 멤버 초대 응답
export interface InviteMemberResponse {
  result: boolean;
  data: {
    id: number;
    projectId: number;
    projectName: string;
    role: MemberRole;
    email: string;
    token: string;
    expiresAt: string;
    status: "pending";
    createdAt: string;
    updatedAt: string;
  };
}

// 초대 목록 아이템
export interface InvitationListItem {
  id: number;
  projectId: number;
  projectName: string;
  role: MemberRole;
  email: string;
  token: string;
  expiresAt: string;
  status: "pending" | "accepted" | "expired";
  createdAt: string;
  updatedAt: string;
}

// 초대 목록 응답
export interface InvitationListResponse {
  result: boolean;
  data: {
    invitations: InvitationListItem[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

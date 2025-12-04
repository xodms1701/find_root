export interface Hangyeol {
  generation: number; // 세 (예: 21세)
  character: string; // 항렬자 (예: "영")
}

export interface Branch {
  name: string; // 파 이름 (예: "삼현파")
  description?: string; // 파에 대한 설명
  hangyeolTable: Hangyeol[]; // 항렬표
}

export interface Clan {
  name: string; // 본관 (예: "김해")
  branches: Branch[]; // 파 목록
}

export interface Surname {
  name: string; // 성씨 (예: "김")
  clans: Clan[]; // 본관 목록
}

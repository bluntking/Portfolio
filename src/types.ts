export type Theme = 'dark' | 'light';

export type Track = 'Finance & Strategy' | 'Product & Tech';

export interface ProjectOutcome {
  label: string;
  value: string;
}

export interface ProjectLinks {
  github: string;
  live: string;
  apk: string;
}

export interface CoverMedia {
  type: 'video' | 'image' | 'none';
  src: string;
  poster: string;
  frame?: 'phone' | 'browser' | 'document' | 'none';
}

export interface Project {
  slug: string;
  index: string;
  title: string;
  track: Track;
  year: string;
  summary: string;
  problem: string;
  approach: string;
  outcomes: ProjectOutcome[];
  tools: string[];
  links: ProjectLinks;
  coverMedia: CoverMedia;
  driveFolderId: string;
  bg: string;
  accent: string;
  lightBg: string;
  lightAccent: string;
  accentInk: string;
}

export type DriveFileKind =
  | 'pdf'
  | 'slides'
  | 'sheet'
  | 'doc'
  | 'video'
  | 'image'
  | 'other';

export interface DriveFile {
  id: string;
  name: string;
  kind: DriveFileKind;
  sizeBytes?: number;
  modifiedTime?: string;
}

export type DriveManifest = Record<string, DriveFile[]>;

export type Route =
  | { view: 'work' }
  | { view: 'about' }
  | { view: 'contact' }
  | { view: 'project'; slug: string };

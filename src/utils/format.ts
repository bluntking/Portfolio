import type { DriveFileKind, Project, Theme } from '../types';

export function getProjectColors(
  project: Project,
  theme: Theme
): { bg: string; accent: string } {
  if (theme === 'light') {
    return {
      bg: project.lightBg ?? '#f3dedb',
      accent: project.lightAccent ?? '#b83614',
    };
  }
  return {
    bg: project.bg ?? '#3a1118',
    accent: project.accent ?? '#ff6b2c',
  };
}

export function formatFileSize(bytes?: number): string {
  if (bytes === undefined || !Number.isFinite(bytes) || bytes <= 0) {
    return '';
  }
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  const decimals = unitIndex === 0 ? 0 : value >= 10 ? 0 : 1;
  return `${value.toFixed(decimals)} ${units[unitIndex]}`;
}

export function formatFileKindLabel(kind: DriveFileKind): string {
  switch (kind) {
    case 'pdf':
      return 'PDF';
    case 'slides':
      return 'Slides';
    case 'sheet':
      return 'Sheet';
    case 'doc':
      return 'Doc';
    case 'video':
      return 'Video';
    case 'image':
      return 'Image';
    default:
      return 'File';
  }
}

export function isPlaceholderId(id: string | undefined): boolean {
  return !id || id.trim() === '' || id.startsWith('REPLACE_WITH_');
}

export function getIstTimeString(now = new Date()): string {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  return `IST ${formatter.format(now)}`;
}

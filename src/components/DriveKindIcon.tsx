import {
  File,
  FileText,
  Image as ImageIcon,
  Play,
  Presentation,
  Table,
} from 'lucide-react';
import type { DriveFileKind } from '../types';

interface DriveKindIconProps {
  kind: DriveFileKind;
  size?: number;
  className?: string;
}

/**
 * Renders a Lucide icon matching a synced Google Drive file kind.
 */
export function DriveKindIcon({
  kind,
  size = 17,
  className = 'drive-file-icon',
}: DriveKindIconProps) {
  const props = {
    size,
    strokeWidth: 1.5,
    className,
    'aria-hidden': true as const,
  };

  switch (kind) {
    case 'pdf':
    case 'doc':
      return <FileText {...props} />;
    case 'sheet':
      return <Table {...props} />;
    case 'slides':
      return <Presentation {...props} />;
    case 'video':
      return <Play {...props} />;
    case 'image':
      return <ImageIcon {...props} />;
    default:
      return <File {...props} />;
  }
}

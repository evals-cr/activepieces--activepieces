import { t } from 'i18next';
import { File, FileText, Image, LucideIcon, Table2 } from 'lucide-react';

function kindOf({
  name,
  mediaType,
}: {
  name: string;
  mediaType: string;
}): FileKind {
  const extension = name.split('.').pop()?.toLowerCase() ?? '';
  if (mediaType.startsWith('image/') || IMAGE_EXTENSIONS.includes(extension)) {
    return { label: t('Image'), icon: Image, isImage: true };
  }
  if (mediaType === 'application/pdf' || extension === 'pdf') {
    return { label: 'PDF', icon: FileText, isImage: false };
  }
  if (mediaType === 'text/csv' || extension === 'csv') {
    return { label: 'CSV', icon: Table2, isImage: false };
  }
  return { label: t('File'), icon: File, isImage: false };
}

function formatSize({ bytes }: { bytes: number }): string {
  if (bytes < KB) return `${bytes} B`;
  const kilobytes = Math.round(bytes / KB);
  if (kilobytes < KB) return `${kilobytes} KB`;
  return `${(bytes / MB).toFixed(1)} MB`;
}

const IMAGE_EXTENSIONS = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg'];
const KB = 1024;
const MB = KB * KB;

type FileKind = { label: string; icon: LucideIcon; isImage: boolean };

export const fileUtils = { kindOf, formatSize };

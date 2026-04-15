import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Returns the secure internal proxy URL for downloading a file
 */
export function getProxyDownloadUrl(id: string) {
  if (!id) return '';
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';
  const token = typeof window !== 'undefined' ? localStorage.getItem('hh_token') : '';
  return `${apiUrl}/api/files/download/${id}${token ? `?token=${encodeURIComponent(token)}` : ''}`;
}

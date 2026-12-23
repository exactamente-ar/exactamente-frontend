import type { APIRoute } from 'astro';
import { linkPreviewResponse } from '@/features/home/services/linkPreview';

export const prerender = false;

export const GET: APIRoute = ({ url }) =>
  linkPreviewResponse(url.searchParams.get('faculty'), url.searchParams.get('link'));

import type { fetchSavedImageContent } from "./images";

const jsonHeaders = {
  'Content-Type': 'application/json',
};

export const routes = {
  login: {
    url: '/api/auth/login',
    method: 'POST',
    headers: jsonHeaders,
  },
  register: {
    url: '/api/auth/register',
    method: 'POST',
    headers: jsonHeaders,
  },
  processImage: {
    url: '/api/images/process',
    method: 'POST',
  },
  fetchSavedImages: {
    url: '/api/images',
    method: 'GET',
  },
  saveImage: {
    url: '/api/images/save',
    method: 'POST',
  },
  fetchSavedImageContent: {
    url: (imageId: string) =>
    `/api/images/${encodeURIComponent(imageId)}/content`,
    method: 'GET',
  },
  deleteSavedImage: {
    url: (imageId: string) =>
      `/api/images/${encodeURIComponent(imageId)}`,
    method: `DELETE`,
  }
} as const;

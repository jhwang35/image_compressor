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
  saveImage: {
    url: '/api/images/save',
    method: 'POST',
  },
} as const;

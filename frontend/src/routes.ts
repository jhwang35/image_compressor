const jsonHeaders = {
  'Content-Type': 'application/json',
};

export const routes = {
  login: {
    url: '/login',
    method: 'POST',
    headers: jsonHeaders,
  },
  register: {
    url: '/register',
    method: 'POST',
    headers: jsonHeaders,
  },
  processImage: {
    url: '/images/process',
    method: 'POST',
  },
} as const;

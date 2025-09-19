import 'dotenv/config';

export default ({ config }) => {
  return {
    ...config,
    extra: {
      ...config.extra,
      API_BASE: process.env.API_BASE || 'http://localhost:4000',
    },
  };
};
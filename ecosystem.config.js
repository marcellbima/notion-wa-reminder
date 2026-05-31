module.exports = {
  apps: [
    {
      name: 'notion-wa-reminder',
      script: 'src/index.js',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '256M',
      env: {
        NODE_ENV: 'production',
      },
      // PM2 will source the .env file automatically when using env_file
      // Requires PM2 >= 5.x  (env_file key)
      env_file: '.env',
      error_file: 'logs/error.log',
      out_file: 'logs/out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,
    },
  ],
};

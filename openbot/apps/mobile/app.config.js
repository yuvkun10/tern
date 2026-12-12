module.exports = ({config}) => ({
  ...config,
  experiments: {
    ...config.experiments,
    ...(process.env.TERN_WEB_PATH ? {baseUrl: process.env.TERN_WEB_PATH} : {})
  }
})

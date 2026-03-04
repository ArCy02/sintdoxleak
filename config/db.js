let config = {
  maintenance: false,
};

module.exports = {
  getConfig: async () => config,
  setMaintenance: async (status) => {
    config.maintenance = status;
  },
};

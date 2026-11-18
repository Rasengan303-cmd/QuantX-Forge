export function createCdnService(r2) {
  return {
    async getAsset(key) {
      if (!key) return null;
      return r2.get(key);
    },
  };
}


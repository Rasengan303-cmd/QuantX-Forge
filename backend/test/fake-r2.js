function toBuffer(stream) {
  const chunks = [];
  return new Promise((resolve, reject) => {
    stream.on("data", (chunk) =>
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)),
    );
    stream.on("end", () => resolve(Buffer.concat(chunks)));
    stream.on("error", reject);
  });
}

/** In-memory R2 fake for offline contract tests. */
export function createFakeR2() {
  const store = new Map();
  const types = new Map();

  return {
    store,
    types,
    async put(key, body, opts = {}) {
      const buf = Buffer.isBuffer(body) ? body : await toBuffer(body);
      store.set(key, buf);
      types.set(key, opts.contentType ?? "application/octet-stream");
    },
    async get(key) {
      const buf = store.get(key);
      if (!buf) return null;
      return {
        body: buf,
        contentType: types.get(key) ?? null,
        size: buf.length,
      };
    },
  };
}


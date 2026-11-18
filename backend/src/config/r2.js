// Cloudflare R2 client over its S3-compatible API.
// Endpoint: https://<account_id>.r2.cloudflarestorage.com

import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";

export class R2Client {
  constructor({ bucket, accountId, accessKeyId, secretAccessKey }) {
    this.bucket = bucket;
    this.s3 = new S3Client({
      region: "auto",
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      forcePathStyle: true,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });
  }

  async put(key, body, opts = {}) {
    await this.s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: body,
        ContentType: opts.contentType,
        ContentLength: opts.contentLength,
      }),
    );
  }

  async get(key) {
    try {
      const out = await this.s3.send(
        new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      );
      if (!out.Body) return null;
      return {
        body: out.Body,
        contentType: out.ContentType ?? null,
        size: out.ContentLength,
        etag: out.ETag,
      };
    } catch (err) {
      if (err?.name === "NoSuchKey" || err?.$metadata?.httpStatusCode === 404) {
        return null;
      }
      throw err;
    }
  }
}

export function createR2Client(cfg) {
  return new R2Client({
    bucket: cfg.R2_BUCKET,
    accountId: cfg.CF_ACCOUNT_ID,
    accessKeyId: cfg.R2_ACCESS_KEY_ID,
    secretAccessKey: cfg.R2_SECRET_ACCESS_KEY,
  });
}


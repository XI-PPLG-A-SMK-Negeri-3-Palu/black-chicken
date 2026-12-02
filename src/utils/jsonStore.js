const fs = require('fs/promises');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const writeQueues = new Map();

function getRedisConfig() {
  const url = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '').replace(/\/+$/, '');
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';
  if (!url || !token) return null;
  return { url, token };
}

function getStorageKey(filePath) {
  return 'bc:' + path.basename(filePath);
}

function getWritablePath(filePath) {
  if (process.env.VERCEL) {
    return path.join(os.tmpdir(), 'bc-' + path.basename(filePath));
  }
  return filePath;
}

async function readLocalSeed(filePath) {
  const raw = await fs.readFile(filePath, 'utf-8');
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : [];
}

async function redisCommand(config, commandParts) {
  const response = await fetch(config.url, {
    method: 'POST',
    headers: {
      Authorization: 'Bearer ' + config.token,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(commandParts)
  });

  if (!response.ok) {
    throw new Error('Redis request gagal dengan status ' + response.status);
  }
  return response.json();
}

async function readFromRedis(config, filePath) {
  const key = getStorageKey(filePath);
  const res = await redisCommand(config, ['GET', key]);
  if (typeof res.result === 'string') {
    const parsed = JSON.parse(res.result);
    if (Array.isArray(parsed)) return parsed;
  }
  const seed = await readLocalSeed(filePath);
  await redisCommand(config, ['SET', key, JSON.stringify(seed)]);
  return seed;
}

async function writeToRedis(config, filePath, data) {
  const key = getStorageKey(filePath);
  await redisCommand(config, ['SET', key, JSON.stringify(data)]);
}

async function ensureTmpFile(filePath, targetPath) {
  if (filePath === targetPath) return;
  try {
    await fs.access(targetPath);
  } catch {
    const seed = await readLocalSeed(filePath);
    await writeJsonAtomic(targetPath, seed);
  }
}

async function writeJsonAtomic(filePath, data) {
  const tempPath = filePath + '.' + crypto.randomBytes(6).toString('hex') + '.tmp';
  const payload = JSON.stringify(data, null, 2) + '\n';
  await fs.writeFile(tempPath, payload, 'utf-8');
  await fs.rename(tempPath, filePath);
}

async function readJsonArray(filePath) {
  const redis = getRedisConfig();
  if (redis) {
    return readFromRedis(redis, filePath);
  }

  const targetPath = getWritablePath(filePath);
  await ensureTmpFile(filePath, targetPath);
  return readLocalSeed(targetPath);
}

function updateJsonArray(filePath, updater) {
  const prev = writeQueues.get(filePath) || Promise.resolve();
  const nextTask = prev
    .catch(() => {})
    .then(async () => {
      const redis = getRedisConfig();
      const current = await readJsonArray(filePath);
      const result = await updater(current);
      if (result && result.save) {
        if (redis) {
          await writeToRedis(redis, filePath, result.data);
        } else {
          const targetPath = getWritablePath(filePath);
          await writeJsonAtomic(targetPath, result.data);
        }
      }
      return result ? result.output : undefined;
    });

  writeQueues.set(filePath, nextTask);
  return nextTask;
}

module.exports = { readJsonArray, updateJsonArray };

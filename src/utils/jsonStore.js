const fs = require('fs/promises');
const crypto = require('crypto');

const writeQueues = new Map();

async function readJsonArray(filePath) {
  const raw = await fs.readFile(filePath, 'utf-8');
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : [];
}

async function writeJsonAtomic(filePath, data) {
  const tempPath = filePath + '.' + crypto.randomBytes(6).toString('hex') + '.tmp';
  const payload = JSON.stringify(data, null, 2) + '\n';
  await fs.writeFile(tempPath, payload, 'utf-8');
  await fs.rename(tempPath, filePath);
}

function updateJsonArray(filePath, updater) {
  const prev = writeQueues.get(filePath) || Promise.resolve();
  const nextTask = prev
    .catch(() => {})
    .then(async () => {
      const current = await readJsonArray(filePath);
      const result = await updater(current);
      if (result && result.save) {
        await writeJsonAtomic(filePath, result.data);
      }
      return result ? result.output : undefined;
    });

  writeQueues.set(filePath, nextTask);
  return nextTask;
}

module.exports = { readJsonArray, updateJsonArray };

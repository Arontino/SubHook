const { randomBytes } = require('node:crypto');
const { mkdir, readFile, rename, rm, writeFile } = require('node:fs/promises');
const { resolve } = require('node:path');

const uploadDirectory = resolve(__dirname, '..', 'upload');
const extensions = new Map([
  ['image/png', 'png'],
  ['image/jpeg', 'jpg'],
  ['image/webp', 'webp'],
]);

function filePath(filename) {
  if (!/^[a-f0-9]{64}\.(png|jpg|webp)$/.test(filename)) {
    throw new Error('Некорректное имя файла иконки');
  }
  return resolve(uploadDirectory, filename);
}

async function saveIcon(data, mime) {
  const extension = extensions.get(mime);
  if (!extension) throw new Error('Неизвестный формат иконки');
  const id = randomBytes(32).toString('hex');
  const filename = id + '.' + extension;
  const destination = filePath(filename);
  const temporary = resolve(uploadDirectory, '.' + randomBytes(16).toString('hex') + '.tmp');

  await mkdir(uploadDirectory, { recursive: true });
  try {
    await writeFile(temporary, data, { flag: 'wx' });
    await rename(temporary, destination);
  } catch (error) {
    await rm(temporary, { force: true }).catch(() => {});
    throw error;
  }

  return filename;
}

function readIcon(filename) {
  return readFile(filePath(filename));
}

function deleteIcon(filename) {
  return rm(filePath(filename), { force: true });
}

module.exports = { saveIcon, readIcon, deleteIcon };

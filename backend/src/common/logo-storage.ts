import { BadRequestException, Logger, NotFoundException, StreamableFile } from '@nestjs/common';
import { QueryTypes } from 'sequelize';
import type { Sequelize } from 'sequelize-typescript';
import { deleteIcon, readIcon, saveIcon } from '../../config/upload-storage.cjs';

export const logoSizeLimit = 2 * 1024 * 1024;
const logger = new Logger('LogoStorage');

function imageType(data: Buffer) {
  if (data.length > 24 && data.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) {
    return 'image/png';
  }
  if (data.length > 4 && data.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))) {
    return 'image/jpeg';
  }
  if (data.length > 15 && data.toString('ascii', 0, 4) === 'RIFF' && data.toString('ascii', 8, 12) === 'WEBP') {
    return 'image/webp';
  }
  return undefined;
}

export async function streamLogo(filename: string | null, mime: string | null, message: string) {
  if (!filename || !mime) throw new NotFoundException(message);
  try {
    const data = await readIcon(filename);
    return new StreamableFile(data, { type: mime, length: data.length });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new NotFoundException(message);
    }
    throw error;
  }
}

export async function removeUnusedLogo(db: Sequelize, filename: string | null) {
  if (!filename) return;
  try {
    const [reference] = await db.query<{ used: boolean }>(
      'SELECT EXISTS (SELECT 1 FROM services WHERE logo_file = :filename) AS used',
      { replacements: { filename }, type: QueryTypes.SELECT },
    );
    if (reference && !reference.used) await deleteIcon(filename);
  } catch (error) {
    logger.warn(`Не удалось удалить неиспользуемую иконку ${filename}: ${(error as Error).message}`);
  }
}

export interface StoredLogo {
  logoFile: string;
  logoMime: string;
}

export async function withStoredLogo<T>(
  db: Sequelize,
  file: Express.Multer.File | undefined,
  write: (logo?: StoredLogo) => Promise<{ value: T; previousLogo?: string | null }>,
): Promise<T> {
  if (!file) return (await write()).value;

  if (file.size > logoSizeLimit) {
    throw new BadRequestException('Выберите изображение размером до 2 МБ');
  }
  const mime = imageType(file.buffer);
  if (!mime || mime !== file.mimetype) {
    throw new BadRequestException('Допустимы изображения PNG, JPEG и WebP');
  }

  const filename = await saveIcon(file.buffer, mime);
  let result: { value: T; previousLogo?: string | null };
  try {
    result = await write({ logoFile: filename, logoMime: mime });
  } catch (error) {
    await removeUnusedLogo(db, filename);
    throw error;
  }

  await removeUnusedLogo(db, result.previousLogo ?? null);
  return result.value;
}

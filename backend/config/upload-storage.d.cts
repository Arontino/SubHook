export function saveIcon(data: Buffer, mime: string): Promise<string>;
export function readIcon(filename: string): Promise<Buffer>;
export function deleteIcon(filename: string): Promise<void>;

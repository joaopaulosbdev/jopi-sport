import { readdir } from 'node:fs/promises';
import { join } from 'node:path';

export const dynamic = 'force-static';

export async function GET() {
  const directory = join(process.cwd(), 'public', 'fotos-catalogo');
  const entries = await readdir(directory, { withFileTypes: true }).catch((error: NodeJS.ErrnoException) => {
    if (error.code === 'ENOENT') return [];
    throw error;
  });

  const photos = entries
    .filter((entry) => entry.isFile() && /^[a-z0-9][a-z0-9-]*\.webp$/.test(entry.name))
    .map((entry) => entry.name)
    .sort();

  return Response.json(photos);
}

import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

const LOGS_DIR = path.join(process.cwd(), 'logs');

const isAllowedExt = (name) => /\.(txt|log|log\.gz)$/i.test(name);
const isSafeName = (name) => /^[\w.\-]+$/.test(name);

export const listLogs = (req, res) => {
  try {
    if (!fs.existsSync(LOGS_DIR)) return res.json({ files: [], pagination: { page: 1, limit: 10, totalPages: 1, total: 0 } });

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.max(1, Math.min(100, parseInt(req.query.limit, 10) || 10));

    const entries = fs.readdirSync(LOGS_DIR).filter(isAllowedExt).sort((a, b) => {
      // sort desc by mtime
      const sa = fs.statSync(path.join(LOGS_DIR, a)).mtime.getTime();
      const sb = fs.statSync(path.join(LOGS_DIR, b)).mtime.getTime();
      return sb - sa;
    });

    const total = entries.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const start = (page - 1) * limit;
    const pageEntries = entries.slice(start, start + limit);

    const files = pageEntries.map((name) => {
      const fp = path.join(LOGS_DIR, name);
      const stat = fs.statSync(fp);
      return {
        name,
        size: stat.size,
        modifiedAt: stat.mtime,
        compressed: /\.gz$/i.test(name),
        url: `/admin/dashboard/logs/${encodeURIComponent(name)}?download=true`,
        urlRaw: `/admin/dashboard/logs/${encodeURIComponent(name)}?raw=true`,
      };
    });

    res.json({ files, pagination: { page, limit, totalPages, total } });
  } catch (e) {
    res.status(500).json({ message: 'Failed to list logs', error: e.message });
  }
};

export const getLogFile = (req, res) => {
  try {
    const name = req.params.name;
    if (!isSafeName(name) || !isAllowedExt(name)) {
      return res.status(400).json({ message: 'Invalid file name' });
    }

    const fp = path.join(LOGS_DIR, name);
    if (!fs.existsSync(fp)) return res.status(404).json({ message: 'File not found' });

    const wantsRaw = String(req.query.raw).toLowerCase() === 'true';       // stream decompressed text
    const wantsDownload = String(req.query.download).toLowerCase() === 'true'; // send compressed/original

    // If not gzip, just send the file
    if (!/\.gz$/i.test(name)) {
      if (wantsDownload) return res.sendFile(name, { root: LOGS_DIR });
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      return fs.createReadStream(fp).pipe(res);
    }

    // .log.gz handling
    if (wantsDownload) {
      // Send compressed as-is
      res.setHeader('Content-Type', 'application/gzip');
      res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
      return fs.createReadStream(fp).pipe(res);
    }

    // raw=true → decompress and stream text
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    const stream = fs.createReadStream(fp);
    const unzip = zlib.createGunzip();
    stream.on('error', (e) => res.status(500).end(`Read error: ${e.message}`));
    unzip.on('error', (e) => res.status(500).end(`Decompress error: ${e.message}`));
    return stream.pipe(unzip).pipe(res);
  } catch (e) {
    res.status(500).json({ message: 'Failed to fetch log file', error: e.message });
  }
};
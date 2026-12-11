export interface ParsedGitHubUrl {
  owner: string;
  repo: string;
  branch: string;
  path: string;
  rawUrl: string;
  jsdelivrBase: string;
}

const getCleanPath = (url: string): string => {
  if (!url) return '';
  return url.split(/[?#]/)[0].toLowerCase();
};

export const parseGitHubUrl = (url: string): ParsedGitHubUrl | null => {
  if (!url) return null;
  const cleanUrl = url.split(/[?#]/)[0];

  // Pattern 1: https://github.com/owner/repo/blob/branch/path/to/file
  const blobMatch = cleanUrl.match(
    /^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/([^/]+)\/(.+)$/i
  );
  if (blobMatch) {
    const [, owner, repo, branch, filePath] = blobMatch;
    const lastSlash = filePath.lastIndexOf('/');
    const dirPath = lastSlash !== -1 ? filePath.slice(0, lastSlash + 1) : '';
    return {
      owner,
      repo,
      branch,
      path: filePath,
      rawUrl: `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${filePath}`,
      jsdelivrBase: `https://cdn.jsdelivr.net/gh/${owner}/${repo}@${branch}/${dirPath}`,
    };
  }

  // Pattern 2: https://raw.githubusercontent.com/owner/repo/refs/heads/branch/path/to/file
  const rawRefsMatch = cleanUrl.match(
    /^https?:\/\/raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\/refs\/heads\/([^/]+)\/(.+)$/i
  );
  if (rawRefsMatch) {
    const [, owner, repo, branch, filePath] = rawRefsMatch;
    const lastSlash = filePath.lastIndexOf('/');
    const dirPath = lastSlash !== -1 ? filePath.slice(0, lastSlash + 1) : '';
    return {
      owner,
      repo,
      branch,
      path: filePath,
      rawUrl: cleanUrl,
      jsdelivrBase: `https://cdn.jsdelivr.net/gh/${owner}/${repo}@${branch}/${dirPath}`,
    };
  }

  // Pattern 3: https://raw.githubusercontent.com/owner/repo/branch/path/to/file
  const rawMatch = cleanUrl.match(
    /^https?:\/\/raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\/([^/]+)\/(.+)$/i
  );
  if (rawMatch) {
    const [, owner, repo, branch, filePath] = rawMatch;
    const lastSlash = filePath.lastIndexOf('/');
    const dirPath = lastSlash !== -1 ? filePath.slice(0, lastSlash + 1) : '';
    return {
      owner,
      repo,
      branch,
      path: filePath,
      rawUrl: cleanUrl,
      jsdelivrBase: `https://cdn.jsdelivr.net/gh/${owner}/${repo}@${branch}/${dirPath}`,
    };
  }

  return null;
};

export const checkIsDrive = (url: string): boolean => {
  return Boolean(url && (url.includes('drive.google.com') || url.includes('docs.google.com')));
};

export const hasHtmlExtension = (url: string): boolean => {
  return /\.(html|htm)$/i.test(getCleanPath(url));
};

export const hasPdfExtension = (url: string): boolean => {
  return /\.pdf$/i.test(getCleanPath(url));
};

export const hasImageExtension = (url: string): boolean => {
  return /\.(jpeg|jpg|gif|png|webp|svg|bmp|avif)$/i.test(getCleanPath(url));
};

export const hasAudioExtension = (url: string): boolean => {
  return /\.(mp3|wav|ogg|m4a|mp4|m4b|aac|mpeg|flac|opus)$/i.test(getCleanPath(url));
};

export const checkIsGitHubHtml = (url: string): boolean => {
  if (!url || !hasHtmlExtension(url)) return false;
  return (
    Boolean(parseGitHubUrl(url)) ||
    url.includes('raw.githubusercontent.com') ||
    url.includes('gist.githubusercontent.com')
  );
};

export const checkIsKnownWebUrl = (url: string): boolean => {
  if (!url) return false;
  const lower = url.toLowerCase();

  // If it explicitly points to a PDF, image, or audio file, treat as that media instead
  if (hasPdfExtension(url) || hasImageExtension(url) || hasAudioExtension(url)) {
    return false;
  }

  if (hasHtmlExtension(url)) return true;

  const knownWebHosts = [
    'github.io',
    'youtube.com',
    'youtu.be',
    'vimeo.com',
    'geogebra.org',
    'phet.colorado.edu',
    'wordwall.net',
    'padlet.com',
    'canva.com',
    'genial.ly',
    'scratch.mit.edu',
    'codepen.io',
    'codesandbox.io',
    'quizizz.com',
    'kahoot.it',
    'vercel.app',
    'netlify.app',
  ];

  if (knownWebHosts.some((host) => lower.includes(host))) {
    return true;
  }

  if (
    lower.includes('docs.google.com/presentation') ||
    lower.includes('docs.google.com/document') ||
    lower.includes('docs.google.com/spreadsheets') ||
    lower.includes('docs.google.com/forms')
  ) {
    return true;
  }

  return false;
};

export const checkIsImageUrl = (url: string, bookContentType?: string): boolean => {
  if (!url) return bookContentType === 'image';
  if (hasImageExtension(url)) return true;
  if (
    bookContentType === 'image' &&
    !hasPdfExtension(url) &&
    !hasAudioExtension(url) &&
    !hasHtmlExtension(url) &&
    !checkIsKnownWebUrl(url)
  ) {
    return true;
  }
  return false;
};

export const checkIsAudioUrl = (url: string, bookContentType?: string): boolean => {
  if (!url) return bookContentType === 'audio';
  if (hasAudioExtension(url)) return true;
  if (
    bookContentType === 'audio' &&
    !hasPdfExtension(url) &&
    !hasImageExtension(url) &&
    !hasHtmlExtension(url) &&
    !checkIsKnownWebUrl(url)
  ) {
    return true;
  }
  return false;
};

export const checkIsWebOrHtmlUrl = (url: string, bookContentType?: string): boolean => {
  if (!url) return bookContentType === 'web';
  if (checkIsGitHubHtml(url) || hasHtmlExtension(url) || checkIsKnownWebUrl(url)) {
    return true;
  }
  if (
    bookContentType === 'web' &&
    !hasPdfExtension(url) &&
    !hasImageExtension(url) &&
    !hasAudioExtension(url)
  ) {
    return true;
  }
  return false;
};

export const getDirectUrl = (url: string, forIframe: boolean = false): string => {
  if (!url) return '';

  // 1. Google Drive file links
  if (url.includes('drive.google.com')) {
    const idMatch = url.match(/(?:\/d\/|id=)([\w-]+)/);
    if (idMatch && idMatch[1]) {
      const fileId = idMatch[1];
      if (forIframe) {
        return `https://drive.google.com/file/d/${fileId}/preview`;
      }
      return `https://docs.google.com/uc?export=download&id=${fileId}`;
    }
  }

  // 2. Google Docs / Sheets / Slides
  if (url.includes('docs.google.com')) {
    const docMatch = url.match(/docs\.google\.com\/(document|spreadsheets|presentation)\/d\/([\w-]+)/);
    if (docMatch) {
      const [, docType, docId] = docMatch;
      if (docType === 'presentation') {
        return `https://docs.google.com/presentation/d/${docId}/embed?start=false&loop=false&delayms=3000`;
      }
      return `https://docs.google.com/${docType}/d/${docId}/preview`;
    }
  }

  // 3. YouTube watch / short links
  if (forIframe) {
    const ytMatch = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)/);
    if (ytMatch && ytMatch[1]) {
      return `https://www.youtube.com/embed/${ytMatch[1]}`;
    }
  }

  // 4. GitHub blob links -> raw.githubusercontent.com
  const ghParsed = parseGitHubUrl(url);
  if (ghParsed) {
    return ghParsed.rawUrl;
  }

  return url;
};

export const injectBaseHref = (html: string, baseHref: string): string => {
  if (!baseHref || /<base\b/i.test(html)) return html;
  const baseTag = `<base href="${baseHref}">`;
  if (/<head\b[^>]*>/i.test(html)) {
    return html.replace(/<head\b[^>]*>/i, (match) => `${match}\n${baseTag}`);
  }
  return `${baseTag}\n${html}`;
};

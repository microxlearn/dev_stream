export type Channel = {
  name: string;
  url: string;
};

const HLS_URL_PATTERN = /\.m3u8(?:$|[?#])/i;

function extractChannelName(extinfLine: string) {
  const commaIndex = extinfLine.lastIndexOf(",");
  const parsedName = commaIndex >= 0 ? extinfLine.slice(commaIndex + 1).trim() : "";

  return parsedName || "Unnamed Channel";
}

function fallbackChannelName(url: string) {
  try {
    const parsedUrl = new URL(url);
    return parsedUrl.hostname.replace(/^www\./i, "") || "Unnamed Channel";
  } catch {
    return "Unnamed Channel";
  }
}

function normalizeUrl(url: string) {
  try {
    return new URL(url).toString();
  } catch {
    return "";
  }
}

function isPlayableStream(url: string) {
  return HLS_URL_PATTERN.test(url);
}

export function parseM3U(playlist: string): Channel[] {
  const channels: Channel[] = [];
  const seenUrls = new Set<string>();
  let pendingName: string | null = null;

  for (const rawLine of playlist.split(/\r?\n/)) {
    const line = rawLine.trim();

    if (!line) {
      continue;
    }

    if (line.startsWith("#EXTINF")) {
      pendingName = extractChannelName(line);
      continue;
    }

    if (line.startsWith("#")) {
      continue;
    }

    if (!isPlayableStream(line)) {
      pendingName = null;
      continue;
    }

    const url = normalizeUrl(line);

    if (!url || seenUrls.has(url)) {
      pendingName = null;
      continue;
    }

    channels.push({
      name: pendingName ?? fallbackChannelName(url),
      url,
    });
    seenUrls.add(url);
    pendingName = null;
  }

  return channels;
}

import type { Channel } from "@/lib/parseM3U";

export const ALLOWED_CHANNEL_NAMES = [
  "Asianet",
  "Asianet HD",
  "Asianet Plus",
  "Asianet Movies",
  "Surya TV",
  "Surya HD",
  "Surya Movies",
  "Surya Comedy",
  "Surya Music",
  "Mazhavil Manorama",
  "Mazhavil Manorama HD",
  "Flowers TV",
  "Flowers HD",
  "Kairali TV",
  "Kairali WE",
  "Kairali Arabia",
  "Amrita TV",
  "We TV Kerala",
  "Manorama News",
  "Mathrubhumi News",
  "MediaOne TV",
  "MediaOne Gulf",
  "Twentyfour News",
  "Asianet News",
  "Reporter TV",
  "News18 Kerala",
  "Janam TV",
  "Raj News Malayalam",
  "Jaihind TV",
  "DD Malayalam",
  "DD News",
  "Kaumudy TV",
] as const;

const CHANNEL_NAME_ALIASES: Record<string, string> = {
  "24 News": "Twentyfour News",
  "Flowers TV USA": "Flowers TV",
  "Kairali We": "Kairali WE",
  "Media One": "MediaOne TV",
  "We One Kerala": "We TV Kerala",
};

function cleanChannelName(name: string) {
  return name
    .replace(/\s*\([^)]*\)\s*/g, " ")
    .replace(/\s*\[[^\]]*\]\s*/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeChannelName(name: string) {
  return name
    .normalize("NFKD")
    .replace(/[^\w\s+]/g, " ")
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function filterAllowedChannels(channels: Channel[]) {
  const allowedIndexByName = new Map(
    ALLOWED_CHANNEL_NAMES.map((name, index) => [normalizeChannelName(name), index]),
  );
  const selectedChannels = new Map<number, Channel>();

  for (const channel of channels) {
    const cleanedName = cleanChannelName(channel.name);
    const canonicalName = CHANNEL_NAME_ALIASES[cleanedName] ?? cleanedName;
    const normalizedName = normalizeChannelName(canonicalName);
    const matchIndex = allowedIndexByName.get(normalizedName);

    if (matchIndex === undefined || selectedChannels.has(matchIndex)) {
      continue;
    }

    selectedChannels.set(matchIndex, {
      ...channel,
      name: canonicalName,
    });
  }

  return [...selectedChannels.entries()]
    .sort(([leftIndex], [rightIndex]) => leftIndex - rightIndex)
    .map(([, channel]) => channel);
}

import { filterAllowedChannels } from "@/lib/channelAllowlist";
import { NextResponse } from "next/server";
import { parseM3U } from "@/lib/parseM3U";

const PLAYLIST_URL = "https://iptv-org.github.io/iptv/languages/mal.m3u";

export const revalidate = 3600;

export async function GET() {
  try {
    const response = await fetch(PLAYLIST_URL, {
      next: { revalidate },
    });

    if (!response.ok) {
      throw new Error(`Playlist request failed with status ${response.status}`);
    }

    const playlist = await response.text();
    const channels = filterAllowedChannels(parseM3U(playlist));

    if (!channels.length) {
      throw new Error("No requested channels with playable .m3u8 streams were found in the playlist.");
    }

    return NextResponse.json({ channels });
  } catch (error) {
    console.error("Failed to load IPTV playlist:", error);

    return NextResponse.json(
      {
        error: "Unable to load channels right now.",
      },
      { status: 500 },
    );
  }
}

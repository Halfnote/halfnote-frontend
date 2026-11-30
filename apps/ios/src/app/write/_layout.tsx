import type { SearchResult } from "@halfnote/data";
import { Stack } from "expo-router";
import { useState } from "react";
import type { Draft } from "../../features/write/draft";
import { WriteContext } from "../../features/write/context";

export default function WriteLayout() {
  const [drafts, setDrafts] = useState<Record<number, Draft>>({});
  const [album, setAlbum] = useState<SearchResult | null>(null);
  return (
    <WriteContext value={{ drafts, setDrafts, album, setAlbum }}>
      <Stack screenOptions={{ headerShown: false }} />
    </WriteContext>
  );
}

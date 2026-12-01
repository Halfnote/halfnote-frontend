import type { FollowPerson } from "@halfnote/data";
import { usePeople, useUser } from "@halfnote/data/react";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, FlatList, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Avatar, BG, INK, PageHeader, SUB } from "../../../components";
import { TextButton } from "../../../features/onboarding/bits";
import { FollowButton, useProfile } from "../../../features/profile/ProfileView";
import { labelColor } from "../../../features/story/draft";
import { F } from "../../../features/story/kit";

type Tab = "followers" | "following";

export default function People() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ username: string; tab?: Tab }>();
  const { username } = params;
  const [tab, setTab] = useState<Tab>(params.tab === "following" ? "following" : "followers");
  const { user } = useProfile(username);
  const me = useUser().data?.username;
  const people = usePeople(username, tab);

  const tabs: [Tab, string, number | undefined][] = [
    ["followers", "Followers", user?.follower_count],
    ["following", "Following", user?.following_count],
  ];

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <PageHeader title={`@${username}`} />
      <View role="tablist" style={{ marginHorizontal: 20, marginBottom: 12, padding: 3, borderRadius: 12, backgroundColor: "#E1E1E1", flexDirection: "row", gap: 4 }}>
        {tabs.map(([key, label, n]) => (
          <Pressable
            key={key}
            role="tab"
            accessibilityLabel={label}
            aria-selected={tab === key}
            onPress={() => setTab(key)}
            style={{ flex: 1, minHeight: 36, borderRadius: 9, backgroundColor: tab === key ? "#FFFFFF" : "transparent", alignItems: "center", justifyContent: "center" }}
          >
            <Text style={{ fontFamily: F.sans500, fontSize: 13, color: INK }}>{n == null ? label : `${label} · ${n.toLocaleString("en-US")}`}</Text>
          </Pressable>
        ))}
      </View>
      <FlatList
        key={tab}
        data={people.data ?? []}
        keyExtractor={(p) => p.username}
        contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 32 + insets.bottom }}
        onEndReached={() => {
          if (people.hasNextPage && !people.isFetchingNextPage) void people.fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
        renderItem={({ item }) => <Row person={item} self={item.username === me} />}
        ListEmptyComponent={
          people.isPending ? (
            <ActivityIndicator style={{ marginTop: 24 }} />
          ) : (
            <Text style={{ marginTop: 18, marginHorizontal: 8, fontFamily: F.sans, fontSize: 14, color: SUB }}>
              {people.isError ? "Couldn't load this list." : tab === "followers" ? "No followers yet." : "Not following anyone yet."}
            </Text>
          )
        }
        ListFooterComponent={
          people.isFetchingNextPage ? (
            <ActivityIndicator style={{ marginVertical: 16 }} />
          ) : people.isFetchNextPageError ? (
            <TextButton label="Couldn't load more. Try again" onPress={() => void people.fetchNextPage()} />
          ) : null
        }
      />
    </View>
  );
}

function Row({ person, self }: { person: FollowPerson; self: boolean }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 8 }}>
      <Pressable
        role="link"
        accessibilityLabel={`Open ${person.display_name}'s profile`}
        onPress={() => router.push({ pathname: "/user/[username]", params: { username: person.username } })}
        style={({ pressed }) => ({ flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 12, transform: [{ scale: pressed ? 0.98 : 1 }] })}
      >
        <Avatar person={{ username: person.username, name: person.display_name, avatar: person.avatar, avatar_preset: person.avatar_preset }} color={labelColor(person.username)} size={44} />
        <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
          <Text numberOfLines={1} style={{ fontFamily: F.sans600, fontSize: 15, color: INK }}>
            {person.display_name}
          </Text>
          <Text numberOfLines={1} style={{ fontFamily: F.sans, fontSize: 12, color: SUB }}>
            @{person.username}
          </Text>
        </View>
      </Pressable>
      {self ? null : <FollowButton username={person.username} following={person.is_following} compact />}
    </View>
  );
}

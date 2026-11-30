import type { Review, User } from "@halfnote/data";
import { useFollow, useUser, useUserProfile, useUserReviews } from "@halfnote/data/react";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Animated, Pressable, RefreshControl, ScrollView, Text, View, useAnimatedValue } from "react-native";
import Svg, { Circle, Path, SvgXml } from "react-native-svg";
import { AlbumBanner, Avatar, BG, EASE_OUT, INK, SUB, ago, ms } from "../../components";
import { STAMPS_OFF, STAMPS_ON } from "../../svg/ratingStamps";
import { labelColor } from "../story/draft";
import { Art, F, font } from "../story/kit";
import { shortCount, spread } from "./model";

const DARK = "#1d1d1d";
const GREY = "#E1E1E1";

export const profileLink = (username: string) => `https://halfnote.fm/@${username}`;

/**
 * Your own profile (`owner`) or someone else's: the same sheet, with Edit profile in place of Follow.
 * `top` sits above the banner (the tab's header, or nothing under a pushed screen's header).
 */
export function ProfileView({ user, owner, top, bottom, onRefresh }: { user: User; owner: boolean; top?: ReactNode; bottom: number; onRefresh: () => Promise<unknown> }) {
  const reviews = useUserReviews(user.username, 5);
  const scroll = useRef<ScrollView>(null);
  const [reviewsY, setReviewsY] = useState(0);
  const [toast, setToast] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const pull = () => {
    setRefreshing(true);
    void Promise.all([onRefresh(), reviews.refetch()]).finally(() => setRefreshing(false));
  };
  const copyLink = async () => {
    await Clipboard.setStringAsync(profileLink(user.username));
    setToast("Profile link copied");
  };
  const people = (tab: "followers" | "following") => router.push({ pathname: "/user/[username]/people", params: { username: user.username, tab } });

  const name = user.name || user.display_name || user.username;
  const place = user.show_location && user.location ? user.location : null;

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <ScrollView ref={scroll} contentContainerStyle={{ paddingBottom: bottom }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={pull} />}>
        {top}
        <AlbumBanner covers={user.favorite_albums.map((a) => a.cover_url)} />

        <View style={{ marginTop: -34, paddingHorizontal: 20, alignItems: "flex-start", gap: 12 }}>
          <View style={{ padding: 4, borderRadius: 50, backgroundColor: BG, boxShadow: "0 16px 26px -18px rgba(0,0,0,0.6)" }}>
            <Avatar person={{ username: user.username, name, avatar: user.avatar ?? null, avatar_preset: user.avatar_preset }} color={labelColor(user.username)} size={84} />
          </View>
          <View style={{ alignSelf: "stretch", gap: 4 }}>
            <Text role="heading" style={{ fontFamily: F.serif, fontSize: 34, color: INK }}>
              {name}
              <Text style={{ fontFamily: F.sans, fontSize: 13, color: SUB }}>
                {"  "}@{user.username}
                {user.pronouns ? ` · ${user.pronouns}` : ""}
              </Text>
            </Text>
            {user.bio ? <Text style={{ marginTop: 2, fontFamily: F.sans, fontSize: 14, lineHeight: 19, color: "#222" }}>{user.bio}</Text> : null}
            {place ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                <Svg width={11} height={13} viewBox="0 0 12 14" fill="none" stroke={SUB} strokeWidth={1.3}>
                  <Path d="M6 13 C3 9.6 1.5 7.4 1.5 5.2 A4.5 4.5 0 0 1 10.5 5.2 C10.5 7.4 9 9.6 6 13 Z" />
                  <Circle cx={6} cy={5.2} r={1.6} />
                </Svg>
                <Text style={{ fontFamily: F.sans, fontSize: 12, color: SUB }}>{place}</Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={{ paddingTop: 16, paddingHorizontal: 20, flexDirection: "row", gap: 8 }}>
          {owner ? (
            <Button label="Edit profile" dark onPress={() => router.push("/edit-profile")} icon={<Pencil />} />
          ) : (
            <FollowButton username={user.username} following={!!user.is_following} />
          )}
          <Button label="Copy profile link" onPress={() => void copyLink()} />
        </View>

        <View style={{ marginTop: 22, marginHorizontal: 20, paddingVertical: 16, borderRadius: 18, backgroundColor: "#FFFFFF", flexDirection: "row" }}>
          <Stat n={user.review_count ?? 0} label="Reviews" a11y={`${user.review_count ?? 0} reviews, show reviews`} onPress={() => scroll.current?.scrollTo({ y: reviewsY - 12 })} />
          <Stat n={user.follower_count} label="Followers" a11y={`${user.follower_count} followers`} onPress={() => people("followers")} />
          <Stat n={user.following_count} label="Following" a11y={`Following ${user.following_count}`} onPress={() => people("following")} />
        </View>

        {user.rating_counts && user.show_rating_spread ? <Spread counts={user.rating_counts} /> : null}

        <View onLayout={(e) => setReviewsY(e.nativeEvent.layout.y)} style={{ marginTop: 34, marginBottom: 12, marginHorizontal: 20, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}>
          <Text role="heading" style={{ fontFamily: F.serif, fontSize: 32, color: INK }}>
            {owner ? "Your reviews" : "Reviews"}
          </Text>
          {reviews.data?.length ? (
            <Pressable role="link" accessibilityLabel="View all reviews" hitSlop={10} onPress={() => router.push({ pathname: "/user/[username]/reviews", params: { username: user.username } })} style={{ paddingBottom: 6, flexDirection: "row", alignItems: "center", gap: 5 }}>
              <Text style={{ fontFamily: F.sans500, fontSize: 13, color: INK }}>View all</Text>
              <Svg width={10} height={10} viewBox="0 0 10 10" fill="none" stroke={INK} strokeWidth={1.4}>
                <Path d="M2 5 H8 M5.5 2.5 L8 5 L5.5 7.5" />
              </Svg>
            </Pressable>
          ) : null}
        </View>
        {reviews.data?.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={226} decelerationRate="fast" contentContainerStyle={{ gap: 12, paddingHorizontal: 20, paddingTop: 4, paddingBottom: 10 }}>
            {reviews.data.map((r) => (
              <ReviewCard key={r.id} review={r} />
            ))}
          </ScrollView>
        ) : (
          <Text style={{ marginHorizontal: 20, fontFamily: F.sans, fontSize: 14, color: SUB }}>
            {reviews.isPending ? " " : reviews.isError ? "Couldn't load reviews." : owner ? "Reviews you write show up here." : "No reviews yet."}
          </Text>
        )}
      </ScrollView>
      <Toast text={toast} bottom={bottom - 16} setText={setToast} />
    </View>
  );
}

function Button({ label, onPress, dark, icon }: { label: string; onPress: () => void; dark?: boolean; icon?: ReactNode }) {
  return (
    <Pressable
      role="button"
      onPress={onPress}
      style={({ pressed }) => ({ flex: 1, minHeight: 42, borderRadius: 10, backgroundColor: dark ? DARK : GREY, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, transform: [{ scale: pressed ? 0.97 : 1 }] })}
    >
      {icon}
      <Text style={{ fontFamily: F.sans500, fontSize: 14, color: dark ? BG : INK }}>{label}</Text>
    </Pressable>
  );
}

/** Follow / Following for one person. The counts it touches change at once; see useFollow. */
export function FollowButton({ username, following, compact }: { username: string; following: boolean; compact?: boolean }) {
  const follow = useFollow();
  return (
    <Pressable
      role="button"
      aria-pressed={following}
      accessibilityLabel={`${following ? "Unfollow" : "Follow"} @${username}`}
      onPress={() => follow.mutate({ username, follow: !following })}
      style={({ pressed }) => ({
        ...(compact ? { minWidth: 96, minHeight: 36, paddingHorizontal: 12 } : { flex: 1, minHeight: 42 }),
        borderRadius: 10,
        backgroundColor: following ? "#E2E2E2" : DARK,
        alignItems: "center",
        justifyContent: "center",
        transform: [{ scale: pressed ? 0.97 : 1 }],
      })}
    >
      <Text style={{ fontFamily: F.sans600, fontSize: compact ? 13 : 14, color: following ? INK : BG }}>{following ? "Following" : "Follow"}</Text>
    </Pressable>
  );
}

const Pencil = () => (
  <Svg width={13} height={13} viewBox="0 0 16 16" fill="none" stroke={BG} strokeWidth={1.5} strokeLinejoin="round">
    <Path d="M2.5 13.5h3l7.5-7.5-3-3-7.5 7.5z" />
  </Svg>
);

function Stat({ n, label, a11y, onPress }: { n: number; label: string; a11y: string; onPress: () => void }) {
  return (
    <Pressable role="button" accessibilityLabel={a11y} onPress={onPress} style={({ pressed }) => ({ flex: 1, alignItems: "center", gap: 4, transform: [{ scale: pressed ? 0.97 : 1 }] })}>
      <Text style={[font(F.serif, 34, 0.9), { color: INK }]}>{n.toLocaleString("en-US")}</Text>
      <Text style={{ fontFamily: F.sans, fontSize: 12, color: SUB }}>{label}</Text>
    </Pressable>
  );
}

function Spread({ counts }: { counts: number[] }) {
  const { bars, average } = spread(counts);
  return (
    <View
      accessible
      accessibilityLabel={average == null ? "Ratings given: none yet" : `Ratings given, average ${average.toFixed(1)} out of 10`}
      style={{ marginTop: 14, marginHorizontal: 20, flexDirection: "row", gap: 2 }}
    >
      {bars.map((b) => (
        <View key={b.rating} style={{ flex: 1, alignItems: "center", gap: 4 }}>
          <SvgXml xml={(b.top ? STAMPS_ON : STAMPS_OFF)[b.rating - 1]} width={28} height={28} />
          <Text style={{ fontFamily: b.top ? F.sans600 : F.sans, fontSize: 11, color: b.top ? INK : SUB }}>{shortCount(b.count)}</Text>
        </View>
      ))}
    </View>
  );
}

const when = (iso: string) => {
  const a = ago(iso);
  return a === "now" ? "Just now" : `${a} ago`;
};

function ReviewCard({ review }: { review: Review }) {
  return (
    <Pressable
      role="button"
      accessibilityLabel={`${review.album_title} by ${review.album_artist}${review.rating ? `, rated ${review.rating} out of 10` : ""}`}
      onPress={() => router.push(`/review/${review.id}`)}
      style={({ pressed }) => ({ width: 214, borderRadius: 16, backgroundColor: "#FFFFFF", overflow: "hidden", transform: [{ scale: pressed ? 0.98 : 1 }] })}
    >
      <Art uri={review.album_cover ?? undefined} style={{ width: 214, height: 214 }}>
        {review.rating ? (
          <View style={{ position: "absolute", right: 10, bottom: 10 }}>
            <SvgXml xml={STAMPS_ON[review.rating - 1]} width={54} height={54} />
          </View>
        ) : null}
      </Art>
      <View style={{ gap: 6, paddingTop: 12, paddingHorizontal: 14, paddingBottom: 14 }}>
        <Text numberOfLines={1} style={[font(F.serif, 22, 1), { color: INK }]}>
          {review.album_title}
        </Text>
        <Text numberOfLines={2} style={{ minHeight: 36, fontFamily: F.sans, fontSize: 13, lineHeight: 18, color: "#444" }}>
          {review.headline}
        </Text>
        <Text style={{ fontFamily: F.sans, fontSize: 11, color: "#8A8A8A" }}>{when(review.created_at)}</Text>
      </View>
    </Pressable>
  );
}

function Toast({ text, bottom, setText }: { text: string; bottom: number; setText: (text: string) => void }) {
  const t = useAnimatedValue(0);
  useEffect(() => {
    if (!text) return;
    t.setValue(0);
    Animated.timing(t, { toValue: 1, duration: ms(220), easing: EASE_OUT, useNativeDriver: true }).start();
    const timer = setTimeout(() => setText(""), 1800);
    return () => clearTimeout(timer);
  }, [text, t, setText]);
  if (!text) return null;
  const lift = t.interpolate({ inputRange: [0, 1], outputRange: [10, 0] });
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: 0, right: 0, bottom, alignItems: "center" }}>
      <Animated.View
        role="status"
        aria-live="polite"
        style={{ opacity: t, transform: [{ translateY: lift }], paddingVertical: 10, paddingHorizontal: 16, borderRadius: 12, backgroundColor: DARK, flexDirection: "row", alignItems: "center", gap: 8 }}
      >
        <Svg width={12} height={10} viewBox="0 0 12 10" fill="none" stroke={BG} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
          <Path d="M1 5 L4.5 8.5 L11 1.5" />
        </Svg>
        <Text style={{ fontFamily: F.sans500, fontSize: 13, color: BG }}>{text}</Text>
      </Animated.View>
    </View>
  );
}

/** Someone's profile; yours comes from your own (always fresh) profile query instead. */
export function useProfile(username: string) {
  const me = useUser();
  const owner = me.data?.username === username;
  const other = useUserProfile(owner ? "" : username);
  return { user: owner ? me.data : other.data, owner, query: owner ? me : other };
}

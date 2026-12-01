import { useUserReviewPages } from "@halfnote/data/react";
import { router, useLocalSearchParams } from "expo-router";
import { ActivityIndicator, FlatList, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BG, PageHeader, ReviewRow, SUB } from "../../../components";
import { TextButton } from "../../../features/onboarding/bits";
import { Art, F } from "../../../features/story/kit";

export default function Reviews() {
  const insets = useSafeAreaInsets();
  const { username } = useLocalSearchParams<{ username: string }>();
  const reviews = useUserReviewPages(username);

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <PageHeader title={`@${username}'s reviews`} />
      <FlatList
        data={reviews.data ?? []}
        keyExtractor={(r) => String(r.id)}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 4, paddingBottom: 32 + insets.bottom, gap: 10 }}
        onEndReached={() => {
          if (reviews.hasNextPage && !reviews.isFetchingNextPage) void reviews.fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
        renderItem={({ item: r }) => (
          <ReviewRow
            lead={<Art uri={r.album_cover ?? undefined} style={{ width: 56, height: 56, borderRadius: 2 }} />}
            title={r.album_title}
            subtitle={r.album_artist}
            rating={r.rating}
            text={r.headline}
            onPress={() => router.push(`/review/${r.id}`)}
          />
        )}
        ListEmptyComponent={
          reviews.isPending ? (
            <ActivityIndicator style={{ marginTop: 24 }} />
          ) : (
            <Text style={{ marginTop: 18, fontFamily: F.sans, fontSize: 14, color: SUB }}>{reviews.isError ? "Couldn't load reviews." : "No reviews yet."}</Text>
          )
        }
        ListFooterComponent={
          reviews.isFetchingNextPage ? (
            <ActivityIndicator style={{ marginVertical: 16 }} />
          ) : reviews.isFetchNextPageError ? (
            <TextButton label="Couldn't load more. Try again" onPress={() => void reviews.fetchNextPage()} />
          ) : null
        }
      />
    </View>
  );
}

import { useProfile } from "@halfnote/data/react";
import { useLocalSearchParams } from "expo-router";
import { ActivityIndicator, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BG, PageHeader, SUB } from "../../../components";
import { ProfileView } from "../../../features/profile/ProfileView";
import { F } from "../../../features/story/kit";

export default function Profile() {
  const insets = useSafeAreaInsets();
  const { username } = useLocalSearchParams<{ username: string }>();
  const { user, owner, query } = useProfile(username);

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <PageHeader title={`@${username}`} />
      {user ? (
        <ProfileView user={user} owner={owner} bottom={48 + insets.bottom} onRefresh={query.refetch} />
      ) : query.isLoading ? (
        <ActivityIndicator style={{ marginTop: 40 }} />
      ) : (
        <Text style={{ margin: 20, fontFamily: F.sans, fontSize: 15, color: SUB }}>{query.error?.message ?? "User not found"}</Text>
      )}
    </View>
  );
}

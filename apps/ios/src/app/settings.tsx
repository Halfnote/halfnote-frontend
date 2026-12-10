import { ApiError } from "@halfnote/data";
import { useDeleteMe } from "@halfnote/data/react";
import { Alert, Pressable, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { BG, INK, PageHeader } from "../components";
import { ERROR } from "../features/onboarding/bits";
import { F } from "../features/story/kit";
import { logout, replayOnboarding } from "../lib/session";

export default function Settings() {
  const deleteMe = useDeleteMe();

  const remove = () =>
    deleteMe.mutate(undefined, {
      onSuccess: () => void logout(),
      onError: (e) => Alert.alert("Couldn't delete your account", e instanceof ApiError ? e.message : "Check your connection and try again."),
    });

  const confirmDelete = () =>
    Alert.alert("Delete your account?", "Your profile, reviews, follows and favourite albums are deleted for good.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete account", style: "destructive", onPress: remove },
    ]);

  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <PageHeader title="Settings" />
      <View style={{ paddingTop: 8, paddingHorizontal: 20, gap: 22 }}>
        <Pressable role="button" onPress={() => void replayOnboarding()} style={({ pressed }) => [card, { paddingHorizontal: 14, flexDirection: "row", alignItems: "center", justifyContent: "space-between", opacity: pressed ? 0.7 : 1 }]}>
          <Text style={{ fontFamily: F.sans, fontSize: 15, color: INK }}>Replay the welcome tour</Text>
          <Svg width={8} height={12} viewBox="0 0 8 12" fill="none" stroke="#8A8A8A" strokeWidth={1.6}>
            <Path d="M2 1 L6 6 L2 11" />
          </Svg>
        </Pressable>
        <View style={{ gap: 10 }}>
          <Pressable role="button" onPress={() => void logout()} style={({ pressed }) => [card, { alignItems: "center", justifyContent: "center", opacity: pressed ? 0.7 : 1 }]}>
            <Text style={{ fontFamily: F.sans600, fontSize: 15, color: ERROR }}>Sign out</Text>
          </Pressable>
          <Pressable role="button" onPress={confirmDelete} disabled={deleteMe.isPending} hitSlop={8} style={{ minHeight: 44, alignItems: "center", justifyContent: "center" }}>
            <Text style={{ fontFamily: F.sans, fontSize: 14, color: ERROR }}>{deleteMe.isPending ? "Deleting…" : "Delete account"}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const card = { minHeight: 56, borderRadius: 14, backgroundColor: "#FFFFFF" } as const;

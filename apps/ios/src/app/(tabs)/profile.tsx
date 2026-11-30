import { useUser } from "@halfnote/data/react";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import Svg, { Circle, Path, SvgXml } from "react-native-svg";
import { BG, INK } from "../../components";
import { NAVBAR_CLEARANCE } from "../../components/Navbar";
import { OFFLINE, TextButton } from "../../features/onboarding/bits";
import { ProfileView } from "../../features/profile/ProfileView";
import { F } from "../../features/story/kit";
import { LOGO } from "../../svg/logo";

export default function MyProfile() {
  const user = useUser();
  if (user.data) return <ProfileView user={user.data} owner top={<Header />} bottom={NAVBAR_CLEARANCE} onRefresh={user.refetch} />;
  return (
    <View style={{ flex: 1, backgroundColor: BG }}>
      <Header />
      {user.isError ? (
        <View style={{ alignItems: "center", gap: 8, marginTop: 40, paddingHorizontal: 24 }}>
          <Text style={{ fontFamily: F.sans, fontSize: 15, lineHeight: 21, textAlign: "center", color: INK }}>{OFFLINE}</Text>
          <TextButton label="Try again" onPress={() => void user.refetch()} />
        </View>
      ) : (
        <ActivityIndicator style={{ marginTop: 40 }} />
      )}
    </View>
  );
}

function Header() {
  return (
    <View style={{ height: 64, paddingHorizontal: 20, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
      <View accessible accessibilityRole="image" accessibilityLabel="halfnote">
        <SvgXml xml={LOGO} width={73} height={26} />
      </View>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <Round label="Search" onPress={() => router.push("/search")}>
          <Svg width={17} height={17} viewBox="0 0 20 20" fill="none" stroke={INK} strokeWidth={1.7} strokeLinecap="round">
            <Circle cx={8.5} cy={8.5} r={6} />
            <Path d="M13 13 L18 18" />
          </Svg>
        </Round>
        <Round label="Settings" onPress={() => router.push("/settings")}>
          <Svg width={16} height={16} viewBox="0 0 20 20" fill="none" stroke={INK} strokeWidth={1.7} strokeLinecap="round">
            <Path d="M3 5.5 H17 M3 10 H17 M3 14.5 H17" />
          </Svg>
        </Round>
      </View>
    </View>
  );
}

const Round = ({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) => (
  <Pressable
    role="button"
    accessibilityLabel={label}
    onPress={onPress}
    style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, backgroundColor: "#E1E1E1", alignItems: "center", justifyContent: "center", transform: [{ scale: pressed ? 0.97 : 1 }] })}
  >
    {children}
  </Pressable>
);

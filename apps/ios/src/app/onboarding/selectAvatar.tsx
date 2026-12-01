import { ApiError } from "@halfnote/data";
import { useSaveProfile } from "@halfnote/data/react";
import { router } from "expo-router";
import { use } from "react";
import { StyleSheet, Text, View } from "react-native";
import { SvgXml } from "react-native-svg";
import { FaceGrid, Pulse, faceName } from "../../components";
import { FACES } from "../../svg/faces";
import { FieldError, Frame, Heading, OFFLINE, PrimaryButton } from "../../features/onboarding/bits";
import { OnboardingContext } from "../../features/onboarding/context";
import { storeOnboarded } from "../../lib/session";
import { F } from "../../features/story/kit";

function saveError(e: unknown) {
  if (!e) return undefined;
  if (e instanceof ApiError) return e.message;
  return OFFLINE;
}

export default function Face() {
  const { answers, update } = use(OnboardingContext);
  const { face } = answers;
  const save = useSaveProfile();

  const finish = () =>
    save.mutate(
      { avatarPreset: face, onboarded: true },
      {
        onSuccess: async () => {
          await storeOnboarded();
          router.replace("/onboarding/finishOnboarding");
        },
      },
    );

  const error = saveError(save.error);

  return (
    <Frame
      step={3}
      footer={
        <>
          <FieldError text={error} />
          <PrimaryButton label="Finish" onPress={finish} pending={save.isPending} />
        </>
      }
    >
      <View>
        <Heading>Pick a face</Heading>
        <Text style={s.intro}>This is you next to every review. You can change it later.</Text>
      </View>
      <View style={s.preview}>
        <Pulse key={face}>
          <SvgXml xml={FACES[face]} width={132} height={132} />
        </Pulse>
        <Text style={s.name}>{faceName(face)}</Text>
      </View>
      <FaceGrid value={face} onChange={(key) => update({ face: key })} size={68} disabled={save.isPending} />
    </Frame>
  );
}

const s = StyleSheet.create({
  intro: { marginTop: 10, fontFamily: F.sans, fontSize: 14, lineHeight: 20, color: "#555" },
  preview: { marginTop: 12, marginBottom: 14, alignItems: "center", gap: 10 },
  name: { fontFamily: F.sans, fontSize: 14, color: "#444" },
});

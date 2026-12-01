import { ApiError } from "@halfnote/data";
import { useDebounce, useSaveProfile, useUser, useUsernameAvailable } from "@halfnote/data/react";
import { router } from "expo-router";
import { use, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { SUB } from "../../components";
import { Field, FieldError, Frame, Heading, OFFLINE, PrimaryButton, handleNote } from "../../features/onboarding/bits";
import { OnboardingContext } from "../../features/onboarding/context";
import { cleanHandle, suggestHandle, validHandle } from "../../features/onboarding/model";
import { leaveOnboarding, logout, setUsername } from "../../lib/session";
import { F } from "../../features/story/kit";

function saveError(e: unknown) {
  if (!e) return undefined;
  // A username error is shown as "Taken" under the field, not here.
  if (e instanceof ApiError && e.fields.username) return undefined;
  if (e instanceof ApiError) return e.message;
  return OFFLINE;
}

export default function You() {
  const { answers, update } = use(OnboardingContext);
  const { name, handle, handleTouched } = answers;
  const save = useSaveProfile();
  // A replay from Settings: Back returns to the app instead of logging out.
  const replaying = useUser().data?.needs_onboarding === false;
  /** A name someone else claimed after the live check passed. */
  const [lost, setLost] = useState("");

  const valid = validHandle(handle);
  const settled = useDebounce(handle, 400);
  const live = valid && settled === handle;
  const checked = useUsernameAvailable(live ? handle : "").data;

  const note = handleNote(handle, valid, lost, checked);
  const ready = !!name.trim() && valid && handle !== lost && checked?.available !== false;
  const error = saveError(save.error);

  const submit = () => {
    if (!ready || save.isPending) return;
    save.mutate(
      { name: name.trim(), username: handle },
      {
        onSuccess: async (user) => {
          await setUsername(user.username);
          router.push("/onboarding/selectFavAlbum");
        },
        onError: (e) => {
          if (e instanceof ApiError && e.fields.username) setLost(handle);
        },
      },
    );
  };

  return (
    <Frame step={1} onBack={() => void (replaying ? leaveOnboarding() : logout())} footer={<PrimaryButton label="Continue" onPress={submit} disabled={!ready} pending={save.isPending} />}>
      <View style={s.heading}>
        <Heading>{"What should\nwe call you?"}</Heading>
      </View>
      <Field
        label="Name"
        placeholder="Your name"
        value={name}
        onChangeText={(text) => update(handleTouched ? { name: text } : { name: text, handle: suggestHandle(text) })}
        editable={!save.isPending}
        maxLength={100}
        autoCorrect={false}
        textContentType="name"
        style={s.name}
        testID="name"
      />
      <Field
        label="Username"
        placeholder="username"
        prefix="@"
        note={note}
        value={handle}
        onChangeText={(text) => update({ handle: cleanHandle(text), handleTouched: true })}
        editable={!save.isPending}
        maxLength={24}
        autoCapitalize="none"
        autoCorrect={false}
        spellCheck={false}
        returnKeyType="done"
        onSubmitEditing={submit}
        testID="handle"
      />
      <FieldError text={error} />
      <Text style={s.later}>You can change both later.</Text>
    </Frame>
  );
}

const s = StyleSheet.create({
  heading: { marginBottom: 8 },
  name: { fontFamily: F.serif, fontSize: 26 },
  later: { marginTop: 4, fontFamily: F.sans, fontSize: 13, lineHeight: 19, color: SUB },
});

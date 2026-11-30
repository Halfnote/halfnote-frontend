import { ApiError, type User } from "@halfnote/data";
import { useDebounce, useSaveProfile, useSetFavoriteAlbums, useUser, useUsernameAvailable } from "@halfnote/data/react";
import { Toggle } from "@halfnote/ui";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";
import { Avatar, BG, FaceGrid, INK, SUB } from "../components";
import { ERROR, Field, FieldError, OFFLINE, handleNote } from "../features/onboarding/bits";
import { MAX_PICKS, cleanHandle, fromSearch, spotOf, validHandle } from "../features/onboarding/model";
import { BIO_MAX, PRONOUNS_MAX, changes, draftOf, type ProfileDraft } from "../features/profile/model";
import { labelColor } from "../features/story/draft";
import { Art, F, font } from "../features/story/kit";
import { Picker } from "../features/write/Picker";
import { setUsername } from "../lib/session";

export default function EditProfile() {
  const user = useUser().data;
  // Opened from your profile, so the profile is already loaded.
  return user ? <Form user={user} /> : <ActivityIndicator style={{ flex: 1, backgroundColor: BG }} />;
}

type FieldErrors = Partial<Record<"name" | "username" | "pronouns" | "location" | "bio", string>>;

function Form({ user }: { user: User }) {
  const insets = useSafeAreaInsets();
  const save = useSaveProfile();
  const saveBanner = useSetFavoriteAlbums();
  const [draft, setDraft] = useState(() => draftOf(user));
  const [showLocation, setShowLocation] = useState(user.show_location);
  const [showRatingSpread, setShowRatingSpread] = useState(user.show_rating_spread);
  const [slot, setSlot] = useState<number | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failed, setFailed] = useState("");
  const [lost, setLost] = useState("");

  const edit = (change: Partial<ProfileDraft>) => setDraft((d) => ({ ...d, ...change }));
  const current = { ...draft, showLocation, showRatingSpread };
  // `user` is the saved profile: after a save that half worked, only what is still different goes again.
  const pending = changes(draftOf(user), current);
  const dirty = Object.keys(pending.profile).length > 0 || pending.banner !== null;

  const handle = draft.username;
  const valid = validHandle(handle);
  const settled = useDebounce(handle, 400);
  const checking = valid && handle !== user.username;
  const checked = useUsernameAvailable(checking && settled === handle ? handle : "").data;
  const note = handle === user.username ? undefined : handleNote(handle, valid, lost, checked);
  const busy = save.isPending || saveBanner.isPending;
  const canSave = dirty && valid && handle !== lost && checked?.available !== false && !busy;

  const submit = async () => {
    if (!canSave) return;
    setErrors({});
    setFailed("");
    const { profile, banner } = pending;
    const [saved, savedBanner] = await Promise.allSettled([
      Object.keys(profile).length ? save.mutateAsync(profile) : null,
      banner ? saveBanner.mutateAsync(banner) : null,
    ]);
    if (saved.status === "fulfilled" && saved.value) await setUsername(saved.value.username);
    if (saved.status === "fulfilled" && savedBanner.status === "fulfilled") return router.back();

    const e = saved.status === "rejected" ? saved.reason : savedBanner.status === "rejected" ? savedBanner.reason : null;
    if (e instanceof ApiError && Object.keys(e.fields).length) {
      setErrors(e.fields);
      if (e.fields.username) setLost(handle);
    } else if (savedBanner.status === "rejected" && saved.status === "fulfilled") setFailed("Your profile saved, but the banner albums didn't. Try again.");
    else setFailed(e instanceof ApiError ? e.message : OFFLINE);
  };

  const cancel = () => {
    if (!dirty) return router.back();
    Alert.alert("Discard your changes?", undefined, [
      { text: "Keep editing", style: "cancel" },
      { text: "Discard", style: "destructive", onPress: () => router.back() },
    ]);
  };

  const pick = (i: number, album: ReturnType<typeof fromSearch>) => {
    setSlot(null);
    if (spotOf(draft.banner, album.discogsId) >= 0) return;
    const banner = [...draft.banner];
    banner[Math.min(i, banner.length)] = album;
    edit({ banner });
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: BG, paddingTop: insets.top }}>
      <View style={{ height: 60, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Pressable role="button" onPress={cancel} hitSlop={8} style={{ minWidth: 64, minHeight: 44, justifyContent: "center", paddingHorizontal: 8 }}>
          <Text style={{ fontFamily: F.sans, fontSize: 15, color: INK }}>Cancel</Text>
        </Pressable>
        <Text role="heading" style={{ fontFamily: F.sans600, fontSize: 15, color: INK }}>
          Edit profile
        </Text>
        <Pressable
          role="button"
          aria-disabled={!canSave}
          aria-busy={busy}
          disabled={!canSave}
          onPress={() => void submit()}
          style={({ pressed }) => ({ minWidth: 64, minHeight: 36, paddingHorizontal: 16, borderRadius: 10, backgroundColor: canSave || busy ? "#1d1d1d" : "#DCDCDC", alignItems: "center", justifyContent: "center", transform: [{ scale: pressed ? 0.97 : 1 }] })}
        >
          {busy ? <ActivityIndicator color={BG} /> : <Text style={{ fontFamily: F.sans600, fontSize: 14, color: canSave ? BG : "#8A8A8A" }}>Save</Text>}
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 48 + insets.bottom }} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
        <View role="group" accessibilityLabel="Banner albums" style={{ flexDirection: "row" }}>
          {Array.from({ length: MAX_PICKS }, (_, i) => {
            const album = draft.banner[i];
            return (
              <Pressable
                key={i}
                role="button"
                accessibilityLabel={album ? `Banner album ${i + 1}: ${album.title}. Change` : `Banner album ${i + 1}: empty. Choose`}
                onPress={() => setSlot(i)}
                style={({ pressed }) => ({ width: "25%", aspectRatio: 1, opacity: pressed ? 0.85 : 1 })}
              >
                <Art uri={album?.cover} style={{ width: "100%", height: "100%", backgroundColor: "#DADADA" }} />
                <View style={{ position: "absolute", right: 6, top: 6, width: 26, height: 26, borderRadius: 13, backgroundColor: "#1D1D1D", alignItems: "center", justifyContent: "center" }}>
                  <Svg width={13} height={13} viewBox="0 0 16 16" fill="none" stroke="#FAFAF8" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
                    <Path d="M3 13 L3.6 10.4 L10.8 3.2 L12.8 5.2 L5.6 12.4 Z" />
                  </Svg>
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={{ marginTop: -34, paddingHorizontal: 20, alignItems: "flex-start" }}>
          <View style={{ padding: 4, borderRadius: 50, backgroundColor: BG }}>
            <Avatar person={{ username: user.username, name: draft.name, avatar: user.avatar ?? null, avatar_preset: draft.face }} color={labelColor(user.username)} size={84} />
          </View>
        </View>

        <View style={{ marginTop: 22, marginHorizontal: 20, gap: 10 }}>
          <View style={{ paddingTop: 10, paddingHorizontal: 14, paddingBottom: 16, borderRadius: 14, backgroundColor: "#FFFFFF", gap: 12 }}>
            <Text style={{ fontFamily: F.sans, fontSize: 12, color: SUB }}>Face</Text>
            <FaceGrid value={draft.face} onChange={(face) => edit({ face })} size={52} ring="#FFFFFF" disabled={busy} />
          </View>
          <Field
            label="Name"
            placeholder="Your name"
            value={draft.name}
            onChangeText={(name) => edit({ name })}
            error={errors.name}
            maxLength={100}
            autoCorrect={false}
            textContentType="name"
            style={{ fontFamily: F.serif, fontSize: 26 }}
          />
          <Field
            label="Username"
            placeholder="username"
            prefix="@"
            note={note}
            value={handle}
            onChangeText={(text) => edit({ username: cleanHandle(text) })}
            // A name lost to someone else already reads "Taken" in the note.
            error={handle === lost ? undefined : errors.username}
            maxLength={24}
            autoCapitalize="none"
            autoCorrect={false}
            spellCheck={false}
          />
          <View style={{ flexDirection: "row", gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Field label="Pronouns" placeholder="Optional" value={draft.pronouns} onChangeText={(pronouns) => edit({ pronouns })} error={errors.pronouns} maxLength={PRONOUNS_MAX} autoCapitalize="none" autoCorrect={false} />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Location" placeholder="Optional" value={draft.location} onChangeText={(location) => edit({ location })} error={errors.location} maxLength={100} />
            </View>
          </View>
          <Field
            label="Bio"
            placeholder="A line about how you listen."
            note={{ text: `${draft.bio.length} / ${BIO_MAX}`, color: draft.bio.length >= BIO_MAX ? ERROR : SUB }}
            value={draft.bio}
            onChangeText={(bio) => edit({ bio })}
            error={errors.bio}
            maxLength={BIO_MAX}
            multiline
            style={{ minHeight: 66, lineHeight: 22, textAlignVertical: "top" }}
          />
        </View>

        <Text role="heading" style={[font(F.serif, 26, 1), { marginTop: 30, marginBottom: 10, marginHorizontal: 20, color: INK }]}>
          On your profile
        </Text>
        <View style={{ marginHorizontal: 20, borderRadius: 14, backgroundColor: "#FFFFFF", overflow: "hidden" }}>
          <Switch label="Rating breakdown" enabled={showRatingSpread} setEnabled={setShowRatingSpread} />
          <Switch label="Location" note="Shown under your bio" enabled={showLocation} setEnabled={setShowLocation} rule />
        </View>
        <View style={{ marginTop: 12, marginHorizontal: 20 }}>
          <FieldError text={failed} />
        </View>
      </ScrollView>

      <Modal visible={slot !== null} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setSlot(null)}>
        {slot !== null ? (
          <Picker title={`Banner album ${slot + 1}`} heading="Pick an album for your banner" onCancel={() => setSlot(null)} onPick={(album) => pick(slot, fromSearch(album))} />
        ) : null}
      </Modal>
    </KeyboardAvoidingView>
  );
}

function Switch({ label, note, enabled, setEnabled, rule }: { label: string; note?: string; enabled: boolean; setEnabled: (on: boolean | ((on: boolean) => boolean)) => void; rule?: boolean }) {
  return (
    <View style={{ minHeight: 58, paddingHorizontal: 14, flexDirection: "row", alignItems: "center", gap: 12, borderTopWidth: rule ? 1 : 0, borderTopColor: "#DFDFDF" }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontFamily: F.sans, fontSize: 15, color: INK }}>{label}</Text>
        {note ? <Text style={{ fontFamily: F.sans, fontSize: 12, color: SUB }}>{note}</Text> : null}
      </View>
      <Toggle label={label} enabled={enabled} setEnabled={setEnabled} />
    </View>
  );
}

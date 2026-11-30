import type { AvatarPreset, EditProfileInput, User } from "@halfnote/data";
import { fromGrid, samePicks, type AlbumPick } from "../onboarding/model";

export interface SpreadBar {
  rating: number;
  count: number;
  /** The largest bar (all of them on a tie); none when every count is 0. */
  top: boolean;
}

/** `rating_counts` as ten bars, with the average rating, or null when nothing is rated. */
export function spread(counts: number[]): { bars: SpreadBar[]; average: number | null } {
  const max = Math.max(0, ...counts);
  const total = counts.reduce((a, n) => a + n, 0);
  const sum = counts.reduce((a, n, i) => a + n * (i + 1), 0);
  return {
    bars: counts.map((count, i) => ({ rating: i + 1, count, top: max > 0 && count === max })),
    average: total ? sum / total : null,
  };
}

/** "788", "1.2k" */
export const shortCount = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, "")}k` : String(n));

export const BIO_MAX = 60;
export const PRONOUNS_MAX = 24;

/** What Edit Profile edits, as text fields hold it. */
export interface ProfileDraft {
  name: string;
  username: string;
  pronouns: string;
  location: string;
  bio: string;
  face: AvatarPreset;
  showLocation: boolean;
  showRatingSpread: boolean;
  /** A set: order isn't saved. */
  banner: AlbumPick[];
}

export const draftOf = (user: User): ProfileDraft => ({
  name: user.name ?? "",
  username: user.username,
  pronouns: user.pronouns ?? "",
  location: user.location ?? "",
  bio: user.bio ?? "",
  face: user.avatar_preset ?? "cat",
  showLocation: user.show_location,
  showRatingSpread: user.show_rating_spread,
  banner: user.favorite_albums.map(fromGrid),
});

/** Only what differs from `saved`: the profile fields to PUT, and the banner ids when the set changed. */
export function changes(saved: ProfileDraft, draft: ProfileDraft): { profile: EditProfileInput; banner: string[] | null } {
  const profile: EditProfileInput = {};
  const text = (key: "name" | "username" | "pronouns" | "location" | "bio") => {
    const value = draft[key].trim();
    if (value !== saved[key].trim()) profile[key] = value;
  };
  (["name", "username", "pronouns", "location", "bio"] as const).forEach(text);
  if (draft.face !== saved.face) profile.avatarPreset = draft.face;
  if (draft.showLocation !== saved.showLocation) profile.showLocation = draft.showLocation;
  if (draft.showRatingSpread !== saved.showRatingSpread) profile.showRatingSpread = draft.showRatingSpread;
  return { profile, banner: samePicks(saved.banner, draft.banner) ? null : draft.banner.map((a) => a.discogsId) };
}

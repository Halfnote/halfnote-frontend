// Private to @halfnote/data: the only place a Django URL, method, or body shape is written.
import type {
  Activity,
  ActivityFilterType,
  AlbumDetailData,
  AvatarPreset,
  DiscoverResponse,
  FavoriteAlbumsResponse,
  FeedCard,
  FeedPage,
  FollowPerson,
  FollowResponse,
  OnboardingAlbumsResponse,
  ArtistDetails,
  RecentlyViewedResponse,
  Review,
  ReviewLikeResponse,
  SearchAlbumsResponse,
  SearchUsersResponse,
  User,
  UsernameAvailability,
} from "./types";

/** A web File/Blob, or the {uri, name, type} triple React Native's FormData accepts. */
export type Upload = Blob | { uri: string; name: string; type: string };

type Body =
  | { json?: undefined; form?: undefined }
  | { json: unknown; form?: undefined }
  | { json?: undefined; form: Record<string, string | Upload | undefined> };

export type Endpoint<T> = Body & {
  method: "GET" | "POST" | "PUT" | "DELETE";
  /** Relative to baseUrl. Django paths end in "/". */
  path: `/${string}/`;
  query?: Record<string, string | number>;
  /** Boundary parse. */
  parse: (raw: unknown) => T;
};

export interface Credentials {
  username: string;
  password: string;
}
export interface RegisterInput extends Credentials {
  email: string;
  bio?: string;
  avatar?: Upload;
}
export interface ReviewInput {
  discogsId: string;
  rating: number | null;
  headline: string;
  body: string;
  genres?: string[];
  favoriteSongId?: number | null;
}
export interface EditReviewInput {
  reviewId: number;
  rating: number | null;
  headline: string;
  body: string;
  genres?: string[];
  /** Left out keeps the current favourite; null clears it. */
  favoriteSongId?: number | null;
}
/** Only the fields that are set are sent; "" clears a text field. */
export interface EditProfileInput {
  name?: string;
  username?: string;
  pronouns?: string;
  bio?: string;
  location?: string;
  showLocation?: boolean;
  showRatingSpread?: boolean;
  avatar?: Upload;
  avatarPreset?: AvatarPreset;
  banner?: Upload;
  /** Ends onboarding; can't be undone. */
  onboarded?: true;
}
export interface CreateListInput {
  name: string;
  description?: string;
  isPublic?: boolean;
}

const cast = <T>(raw: unknown) => raw as T;
const bool = (value: boolean | undefined) => (value === undefined ? undefined : String(value));
const arrayOrEmpty = <T>(raw: unknown) => (Array.isArray(raw) ? (raw as T[]) : []);
const seg = encodeURIComponent;

export const endpoints = {
  profile: (): Endpoint<User> => ({ method: "GET", path: "/accounts/profile/", parse: cast }),
  editProfile: (input: EditProfileInput): Endpoint<User> => ({
    method: "PUT",
    path: "/accounts/profile/",
    form: {
      name: input.name,
      username: input.username,
      pronouns: input.pronouns,
      bio: input.bio,
      location: input.location,
      show_location: bool(input.showLocation),
      show_rating_spread: bool(input.showRatingSpread),
      avatar: input.avatar,
      avatar_preset: input.avatarPreset,
      banner: input.banner,
      onboarded: bool(input.onboarded),
    },
    parse: cast,
  }),
  usernameAvailable: (username: string): Endpoint<UsernameAvailability> => ({
    method: "GET",
    path: "/accounts/username-available/",
    query: { username },
    parse: cast,
  }),
  /** Replaces the whole set: 0 to 4 ids, in any order. */
  setFavoriteAlbums: (discogsIds: string[]): Endpoint<FavoriteAlbumsResponse> => ({
    method: "PUT",
    path: "/accounts/favorite-albums/",
    json: { discogs_ids: discogsIds },
    parse: cast,
  }),
  onboardingAlbums: (): Endpoint<OnboardingAlbumsResponse> => ({
    method: "GET",
    path: "/music/onboarding/albums/",
    parse: cast,
  }),
  deleteMe: (): Endpoint<void> => ({ method: "DELETE", path: "/accounts/me/", parse: () => undefined }),
  searchUsers: (q: string): Endpoint<SearchUsersResponse> => ({
    method: "GET",
    path: "/accounts/users/search/",
    query: { q },
    parse: cast,
  }),
  userProfile: (username: string): Endpoint<User> => ({
    method: "GET",
    path: `/accounts/users/${seg(username)}/`,
    parse: cast,
  }),
  /** Newest first. The server's default page is 20, its largest 50. */
  userReviews: (username: string, page?: { offset: number; limit: number }): Endpoint<Review[]> => ({
    method: "GET",
    path: `/accounts/users/${seg(username)}/reviews/`,
    query: page,
    parse: arrayOrEmpty<Review>,
  }),
  /** Ordered by username. No total or has_more: a page shorter than `limit` is the last. */
  people: (username: string, kind: "followers" | "following", page: { offset: number; limit: number }): Endpoint<FollowPerson[]> => ({
    method: "GET",
    path: `/accounts/users/${seg(username)}/${kind}/`,
    query: page,
    parse: arrayOrEmpty<FollowPerson>,
  }),
  /** POST follows, DELETE unfollows. Following yourself is a 400. */
  setFollow: (username: string, follow: boolean): Endpoint<FollowResponse> => ({
    method: follow ? "POST" : "DELETE",
    path: `/accounts/users/${seg(username)}/follow/`,
    parse: cast,
  }),
  userActivity: (username: string): Endpoint<Activity[]> => ({
    method: "GET",
    path: `/accounts/users/${seg(username)}/activity/`,
    parse: arrayOrEmpty<Activity>,
  }),
  othersActivity: (type: ActivityFilterType): Endpoint<Activity[]> => ({
    method: "GET",
    path: "/music/activity/",
    query: { type },
    parse: cast,
  }),
  albumDetails: (discogsId: string): Endpoint<AlbumDetailData> => ({
    method: "GET",
    path: `/music/albums/${seg(discogsId)}/`,
    parse: cast,
  }),
  searchAlbums: (q: string): Endpoint<SearchAlbumsResponse> => ({
    method: "GET",
    path: "/music/search/",
    query: { q },
    parse: cast,
  }),
  newReleases: (limit: number): Endpoint<SearchAlbumsResponse> => ({
    method: "GET",
    path: "/music/discovery/new-releases/",
    query: { limit },
    parse: cast,
  }),
  popularAlbums: (limit: number): Endpoint<SearchAlbumsResponse> => ({
    method: "GET",
    path: "/music/discovery/popular/",
    query: { limit },
    parse: cast,
  }),
  artistDetails: (name: string): Endpoint<ArtistDetails> => ({
    method: "GET",
    path: `/music/artists/${seg(name)}/`,
    parse: cast,
  }),
  createReview: (input: ReviewInput): Endpoint<Review> => ({
    method: "POST",
    path: `/music/albums/${seg(input.discogsId)}/review/`,
    // JSON.stringify drops an undefined key, so genres and the favourite song are sent only when set.
    json: { rating: input.rating, headline: input.headline, body: input.body, genres: input.genres, favorite_song_id: input.favoriteSongId },
    parse: cast,
  }),
  editReview: (input: EditReviewInput): Endpoint<Review> => ({
    method: "PUT",
    path: `/music/reviews/${input.reviewId}/`,
    json: { rating: input.rating, headline: input.headline, body: input.body, genres: input.genres, favorite_song_id: input.favoriteSongId },
    parse: cast,
  }),
  recentlyViewed: (): Endpoint<RecentlyViewedResponse> => ({
    method: "GET",
    path: "/music/recently-viewed/",
    parse: cast,
  }),
  recordView: (discogsId: string): Endpoint<void> => ({
    method: "POST",
    path: "/music/recently-viewed/",
    json: { discogs_id: discogsId },
    parse: () => undefined,
  }),
  /** `cursor` is opaque: lifted from the previous page's `next`, never built. */
  feed: (cursor?: string): Endpoint<FeedPage> => ({
    method: "GET",
    path: "/music/feed/",
    query: cursor ? { cursor } : undefined,
    parse: cast,
  }),
  discover: (date: string): Endpoint<DiscoverResponse> => ({
    method: "GET",
    path: "/music/discover/",
    query: { date },
    parse: cast,
  }),
  review: (id: number): Endpoint<Omit<FeedCard, "latest_activity">> => ({
    method: "GET",
    path: `/music/reviews/${id}/`,
    parse: cast,
  }),
  /** PUT likes, DELETE unlikes; both idempotent. */
  setLike: (reviewId: number, liked: boolean): Endpoint<ReviewLikeResponse> => ({
    method: liked ? "PUT" : "DELETE",
    path: `/music/reviews/${reviewId}/like/`,
    parse: cast,
  }),
  createList: (input: CreateListInput): Endpoint<void> => ({
    method: "POST",
    path: "/music/lists/",
    json: { name: input.name, description: input.description, is_public: input.isPublic },
    parse: () => undefined,
  }),
};

export type Endpoints = typeof endpoints;

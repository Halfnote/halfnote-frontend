/** The faces a user can pick instead of a photo, in the design's order. */
export const AVATAR_PRESETS = ["cat", "frog", "ghost", "bunny", "bear", "mushroom", "record", "robot"] as const;
export type AvatarPreset = (typeof AVATAR_PRESETS)[number];

export interface User {
  id: number;
  username: string;
  email?: string;
  name?: string;
  display_name: string;
  bio?: string;
  pronouns: string;
  /** null when the owner hides it from others; "" when unset. */
  location: string | null;
  avatar?: string;
  avatar_preset: AvatarPreset | null;
  /** Reviews rated 1 to 10, index 0 is 1. Unrated reviews aren't counted. null when hidden from others. */
  rating_counts: number[] | null;
  show_location: boolean;
  show_rating_spread: boolean;
  /** Own profile only. */
  needs_onboarding?: boolean;
  banner?: string; // Profile banner image URL
  favorite_genres?: Genre[];
  most_reviewed_genres?: Genre[]; // Includes count field
  follower_count: number;
  following_count: number;
  review_count?: number;
  pinned_reviews?: Review[];
  is_following?: boolean;
  is_staff?: boolean;
  favorite_albums: FavoriteAlbum[];
}

export interface FavoriteAlbum {
  id: string; // UUID
  title: string;
  artist: string;
  year?: number;
  cover_url?: string;
  discogs_id: string;
  user_review_id?: number; // Review ID if user has reviewed this album
  user_rating?: number; // User's rating for this album (1-10)
  user_review_content?: string; // User's review content (truncated to 100 chars)
}

export interface Genre {
  id: number;
  name: string;
  count?: number; // Number of reviews with this genre (only present in most_reviewed_genres)
}

export interface Album {
  id: string; // UUID
  title: string;
  artist: string;
  /** Album page only, in album order: the favourite-song choices. */
  songs?: Song[];
  year?: number;
  cover_url?: string;
  artist_photo_url?: string; // Artist photo from Discogs
  genres?: Genre[]; // Album genres (not user-assigned)
  discogs_id: string;
  label?: string;
  discogs_genres?: string[]; // Original genres from Discogs
  discogs_styles?: string[]; // Original styles from Discogs
  tracklist?: Array<{
    position: string;
    title: string;
    duration?: string;
    artists?: Array<{ name: string }>;
  }>;
  credits?: Array<{
    name: string;
    role: string;
  }>;
  created_at?: string; // ISO datetime
  updated_at?: string; // ISO datetime
  user_review_id?: number; // If user has reviewed this album
  user_rating?: number | null; // User's rating (1-10), null when unrated
}

export interface Review {
  id: number;
  username: string;
  user_avatar: string | null;
  user_avatar_preset: AvatarPreset | null;
  user_is_staff: boolean;
  rating: number | null;
  headline: string;
  body: string;
  content: string; // Read-only: headline + "\n\n" + body, or just headline when body is empty
  created_at: string;
  album_title: string;
  album_artist: string;
  album_cover: string | null;
  album_artist_photo: string | null; // Artist photo URL from Discogs
  album_year?: number;
  album_discogs_id: string; // Discogs ID of the album
  is_pinned: boolean;
  likes_count: number;
  is_liked_by_user: boolean;
  comments_count: number;
  user_genres: Genre[];
  favorite_song: Song | null;
}

export interface AlbumDetailData {
  album: Album; // Full album details with all fields from AlbumSerializer
  reviews: AlbumDetailReview[];
  review_count: number;
  average_rating: number | null;
  rating_count: number;
  exists_in_db: boolean;
  cached: boolean;
}

export type AlbumDetailReview = Review & { is_following_author: boolean };

// Alias for AlbumData - same structure as Album
export type AlbumData = Album;

export interface Comment {
  id: number;
  username: string; // User's username
  user_avatar: string | null; // User's avatar URL
  content: string;
  created_at: string;
}

export interface UserData {
  username: string;
  avatar: string | null;
  is_staff?: boolean;
}

export interface SearchResult {
  id: number; // Discogs numeric ID from search endpoint
  title: string;
  artist: string;
  year?: number;
  cover_image?: string;
  thumb?: string;
  genre?: string[];
  style?: string[];
  artist_photo_url?: string;
  average_rating: number | null;
}

export interface TopRatedAlbum {
  album_title: string;
  artist: string;
  cover_url: string | null;
  rating: number;
  discogs_id: string;
}

export interface UserResult {
  id: number;
  username: string;
  display_name?: string; // From UserFollowSerializer, absent from UserSerializer
  email?: string; // From UserSerializer (search results)
  name?: string; // From UserSerializer (search results)
  bio?: string;
  location?: string; // From UserSerializer (search results)
  avatar: string | null;
  follower_count: number;
  following_count: number;
  review_count: number;
  top_rated_albums?: TopRatedAlbum[]; // From UserSerializer (search results only)
  is_following?: boolean; // Absent from UserSerializer (search), present in UserFollowSerializer
  is_staff?: boolean;
}

export interface Activity {
  id: number;
  activity_type: "review_liked" | "review_created" | "review_pinned" | "user_followed" | "comment_created";
  user: UserData;
  target_user: UserData | null;
  review_details: ReviewActivityDetails | null;
  comment_details: CommentActivityDetails | null;
  created_at: string;
}

export interface ReviewActivityDetails {
  id: number;
  rating: number;
  headline: string;
  body: string;
  content: string; // Truncated to 100 chars
  is_liked_by_user: boolean;
  likes_count: number;
  comments_count: number;
  user_genres: Genre[];
  album: {
    title: string;
    artist: string;
    year?: number;
    cover_url: string | null;
    discogs_id: string;
  };
  user: UserData;
}

export interface CommentActivityDetails {
  id: number;
  content: string;
  created_at: string;
}

// ============= List Types =============

export interface List {
  id: number;
  name: string;
  description: string;
  is_public: boolean;
  created_at: string;
  updated_at: string;
  user: UserData;
  items: ListItem[];
  album_count: number;
  likes_count: number;
  is_liked_by_user: boolean;
}

export interface ListItem {
  id: number;
  album: Album;
  order: number;
  added_at: string;
}

export interface ListSummary {
  id: number;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
  user: UserData;
  album_count: number;
  likes_count: number;
  first_albums: Array<{
    id: string;
    title: string;
    artist: string;
    cover_url: string | null;
  }>;
}

// ============= Artist Details =============

export interface ArtistAlbum {
  id: string; // UUID
  title: string;
  artist: string;
  year?: number;
  cover_url: string | null;
  discogs_id: string;
  avg_rating: number | null;
  review_count: number;
}

export interface ArtistDetails {
  name: string;
  image: string | null;
  bio: string | null;
  albums: ArtistAlbum[];
  album_count: number;
  average_rating: number | null;
}

// ============= This Day In History =============

export interface ThisDayInHistory {
  id: number;
  date: string; // YYYY-MM-DD format
  title: string;
  description: string;
  year?: number;
}

export interface ThisDayInHistoryResponse {
  facts: ThisDayInHistory[];
  date: string; // ISO date string YYYY-MM-DD
}

export interface ListsPageResponse {
  lists: ListSummary[];
  total_count: number;
  has_more: boolean;
}

// ============= Authentication Response =============

export interface AuthResponse {
  username: string;
  bio: string | null;
  avatar: string | null;
  access_token: string;
  refresh_token: string;
}

// ============= Like & Follow Response Types =============

/** A row of a followers or following list. */
export interface FollowPerson {
  id: number;
  username: string;
  display_name: string;
  avatar: string | null;
  avatar_preset: AvatarPreset | null;
  bio: string;
  follower_count: number;
  following_count: number;
  review_count: number;
  /** Whether you follow them; false on your own row. */
  is_following: boolean;
}

export interface FollowResponse {
  action: "followed" | "unfollowed";
  target_user: string;
  following_count: number;
  followers_count: number;
}

export interface ReviewLikeResponse {
  liked: boolean;
  likes_count: number;
}

export interface ListLikeResponse {
  action: "liked" | "unliked";
  like_count: number;
}

export interface PinReviewResponse {
  pinned: boolean;
  message: string;
}

// ============= Likes List Response =============

export interface LikesListResponse {
  users: UserData[];
  total_count: number;
  has_more: boolean;
  next_offset: number | null;
  review?: Review; // Optional, only if include_review=true
}

export interface ListLikesResponse {
  users: UserData[];
  total_count: number;
  has_more: boolean;
  next_offset: number | null;
}

// ============= Search & Discovery Responses =============

export interface RecentlyViewedResponse {
  results: (SearchResult & { viewed_at: string })[];
}

export interface SearchAlbumsResponse {
  results: SearchResult[];
  cached: boolean;
}

export interface SearchUsersResponse {
  users: UserResult[];
}

export interface GenresResponse {
  genres: Genre[];
}

export interface CommentsResponse {
  comments: Comment[];
}

// ============= Favorite Albums Response =============

export interface FavoriteAlbumsResponse {
  albums: Album[];
}

// ============= Onboarding (runbooks/onboarding-contract.md) =============

export interface UsernameAvailability {
  available: boolean;
  /** null when available, "taken", or the rule that was broken. */
  error: string | null;
}

export interface OnboardingAlbum {
  discogs_id: string;
  title: string;
  artist: string;
  year: number | null;
  cover_url: string | null;
}

export interface OnboardingAlbumsResponse {
  albums: OnboardingAlbum[];
}

// ============= Pagination Helper =============

export interface PaginatedResponse<T> {
  results: T[];
  total_count: number;
  has_more: boolean;
  next_offset: number | null;
}

// ============= Activity filter =============

export enum ActivityFilterType {
  INCOMING = "incoming",
  FRIENDS = "friends",
  YOU = "you",
}

// ============= Activity feed (runbooks/activity-contract.md) =============

export interface Person {
  username: string;
  /** May be "": fall back to username. */
  name: string;
  avatar: string | null;
  avatar_preset: AvatarPreset | null;
}

export interface Song {
  id: number;
  position: string;
  title: string;
  duration_seconds: number | null;
}

export type FeedActivityType = "review_created" | "review_liked" | "comment_created";

export interface FeedCard {
  review: {
    id: number;
    rating: number | null;
    headline: string;
    /** "" is a short take, anything else a full review. */
    body: string;
    created_at: string;
    likes_count: number;
    comments_count: number;
    is_liked: boolean;
    favorite_song: Song | null;
  };
  author: Person;
  album: {
    discogs_id: string;
    title: string;
    artist: string;
    year: number | null;
    cover_url: string | null;
    tracklist: Array<{ position: string; title: string; duration?: string }>;
  };
  /** Why the card sits where it does. */
  latest_activity: { type: FeedActivityType; actor: Person; created_at: string };
}

export interface FeedPage {
  next: string | null;
  results: FeedCard[];
}

export interface OnThisDay {
  month: number;
  day: number;
  year: number;
  years_ago: number;
  headline: string;
  body: string;
  discogs_id: string | null;
}

export interface DiscoverResponse {
  top_reviews: Omit<FeedCard, "latest_activity">[];
  on_this_day: OnThisDay | null;
}

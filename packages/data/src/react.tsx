"use client";
import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type DefaultOptions,
  type InfiniteData,
  type QueryClient,
} from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { ApiError, type HalfnoteClient } from "./client";
import { createLikeSync, patchLike, type LikeSync } from "./likeSync";
import type { CreateListInput, EditProfileInput, EditReviewInput, ReviewInput } from "./endpoints";
import type {
  Activity,
  ActivityFilterType,
  AlbumDetailData,
  FeedCard,
  FollowPerson,
  Genre,
  Review,
  User,
} from "./types";
import { queryKeys } from "./queryKeys";
import { CACHE_TIMES } from "./constants";
import { useDebounce } from "./useDebounce";
import { localDate } from "./localDate";
import { nextOffset } from "./paging";

export { useDebounce };

interface HalfnoteContext {
  client: HalfnoteClient;
  likes: LikeSync;
  likeFailed: Set<() => void>;
}

const Context = createContext<HalfnoteContext | null>(null);

// Every cache that can hold a review with a like on it.
const LIKE_CACHES = [
  queryKeys.reviews(),
  queryKeys.activity(),
  ["other"],
  ["albumDetails"],
  queryKeys.feed(),
  ["discover"],
];

function patchCachedLike(queryClient: QueryClient, reviewId: number, liked: boolean) {
  for (const queryKey of LIKE_CACHES) {
    queryClient.setQueriesData({ queryKey }, (old: unknown) => patchLike(old, reviewId, liked));
  }
}

/** Mount inside QueryClientProvider. `client` must be stable (module scope or useState). */
export function HalfnoteProvider({
  client,
  children,
}: {
  client: HalfnoteClient;
  children: ReactNode;
}) {
  const queryClient = useQueryClient();
  const [value] = useState<HalfnoteContext>(() => {
    const likeFailed = new Set<() => void>();
    const likes = createLikeSync({
      send: (id, liked) => client.setLike(id, liked),
      onFailed: (id, liked) => {
        patchCachedLike(queryClient, id, !liked);
        // The flip back is a guess; the refetch puts in the server's real state once it is reachable.
        for (const queryKey of LIKE_CACHES) void queryClient.invalidateQueries({ queryKey });
        likeFailed.forEach((fn) => fn());
      },
    });
    return { client, likes, likeFailed };
  });
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

function useHalfnote(): HalfnoteContext {
  const value = useContext(Context);
  if (!value) throw new Error("Halfnote hooks must be used inside <HalfnoteProvider>");
  return value;
}

function useClient(): HalfnoteClient {
  return useHalfnote().client;
}

export const queryClientDefaults: DefaultOptions = {
  queries: {
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchOnMount: true,
    // A 4xx will fail the same way again; retry other failures once.
    retry: (failureCount, error) =>
      !(error instanceof ApiError && error.status >= 400 && error.status < 500) &&
      failureCount < 1,
  },
  mutations: {
    // Creates and edits are not idempotent.
    retry: 0,
  },
};

/** Wipes every cached query. Call on logout: query keys are not user-scoped. */
export function useClearSession(): () => void {
  const queryClient = useQueryClient();
  return useCallback(() => queryClient.clear(), [queryClient]);
}

export const useUser = () => {
  const client = useClient();
  return useQuery<User, Error>({
    queryKey: queryKeys.user(),
    queryFn: () => client.profile(),
  });
};

/** Pass "" to skip the check. */
export const useUsernameAvailable = (username: string) => {
  const client = useClient();
  return useQuery({
    queryKey: queryKeys.usernameAvailable(username),
    queryFn: () => client.usernameAvailable(username),
    enabled: !!username,
    staleTime: 0,
  });
};

/** The server shuffles on every request, so one fetch is kept for the session. */
export const useOnboardingAlbums = () => {
  const client = useClient();
  return useQuery({
    queryKey: queryKeys.onboardingAlbums(),
    queryFn: () => client.onboardingAlbums(),
    staleTime: Infinity,
  });
};

/** One onboarding step's fields. Unlike useEditProfile, nothing shows until the server has accepted it. */
export const useSaveProfile = () => {
  const client = useClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["saveProfile"],
    mutationFn: (input: EditProfileInput) => client.editProfile(input),
    onSuccess: (user) => queryClient.setQueryData<User>(queryKeys.user(), user),
  });
};

export const useSetFavoriteAlbums = () => {
  const client = useClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["setFavoriteAlbums"],
    mutationFn: (discogsIds: string[]) => client.setFavoriteAlbums(discogsIds),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.user() }),
  });
};

export const useDeleteMe = () => {
  const client = useClient();
  return useMutation({ mutationKey: ["deleteMe"], mutationFn: () => client.deleteMe() });
};

export const useUserProfile = (username: string) => {
  const client = useClient();
  return useQuery({
    queryKey: queryKeys.profile(username),
    queryFn: () => client.userProfile(username),
    enabled: !!username,
  });
};

/** Someone's profile; yours comes from your own (always fresh) profile query instead. */
export function useProfile(username: string) {
  const me = useUser();
  const owner = me.data?.username === username;
  const other = useUserProfile(owner ? "" : username);
  return { user: owner ? me.data : other.data, owner, query: owner ? me : other };
}

export const useUserReviews = (username: string, limit?: number) => {
  const client = useClient();
  return useQuery<Review[]>({
    queryKey: queryKeys.reviewsByUser(username, limit),
    queryFn: () => client.userReviews(username, limit ? { offset: 0, limit } : undefined),
    enabled: !!username,
  });
};

const PAGE = 20;

export const useUserReviewPages = (username: string) => {
  const client = useClient();
  return useInfiniteQuery({
    queryKey: queryKeys.reviewsByUserPages(username),
    queryFn: ({ pageParam }) => client.userReviews(username, { offset: pageParam, limit: PAGE }),
    initialPageParam: 0,
    getNextPageParam: (_last, pages) => nextOffset(pages, PAGE),
    select: (data) => data.pages.flat(),
    enabled: !!username,
  });
};

export const usePeople = (username: string, kind: "followers" | "following") => {
  const client = useClient();
  return useInfiniteQuery({
    queryKey: queryKeys.peopleOf(username, kind),
    queryFn: ({ pageParam }) => client.people(username, kind, { offset: pageParam, limit: PAGE }),
    initialPageParam: 0,
    getNextPageParam: (_last, pages) => nextOffset(pages, PAGE),
    select: (data) => data.pages.flat(),
    enabled: !!username,
  });
};

/**
 * Follow or unfollow someone. Their profile, every loaded people list and your following count
 * change at once, and change back if the request fails.
 */
export const useFollow = () => {
  const client = useClient();
  const queryClient = useQueryClient();

  const flip = (username: string, follow: boolean) => {
    const step = follow ? 1 : -1;
    // A double tap can send the same state twice; only a real change moves the counts.
    let changed = false;
    const apply = <T extends { is_following?: boolean; follower_count: number }>(person: T): T => {
      if (!!person.is_following === follow) return person;
      changed = true;
      return { ...person, is_following: follow, follower_count: person.follower_count + step };
    };
    queryClient.setQueryData<User>(queryKeys.profile(username), (old) => old && apply(old));
    queryClient.setQueriesData<InfiniteData<FollowPerson[]>>({ queryKey: queryKeys.people() }, (old) =>
      old && { ...old, pages: old.pages.map((page) => page.map((p) => (p.username === username ? apply(p) : p))) },
    );
    if (changed) queryClient.setQueryData<User>(queryKeys.user(), (old) => old && { ...old, following_count: old.following_count + step });
    return changed;
  };

  return useMutation({
    mutationKey: ["follow"],
    mutationFn: ({ username, follow }: { username: string; follow: boolean }) => client.setFollow(username, follow),
    onMutate: async ({ username, follow }) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: queryKeys.profile(username) }),
        queryClient.cancelQueries({ queryKey: queryKeys.people() }),
        queryClient.cancelQueries({ queryKey: queryKeys.user() }),
      ]);
      return { changed: flip(username, follow) };
    },
    // Undo only what this tap changed: a repeated tap that changed nothing must not flip the earlier one back.
    onError: (_err, { username, follow }, context) => {
      if (context?.changed) flip(username, !follow);
      void queryClient.invalidateQueries({ queryKey: queryKeys.people() });
    },
    onSettled: (_data, _err, { username }) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.profile(username) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.user() }),
      ]),
  });
};

/** Like or unlike a review. Flips every cached copy now; the network side is debounced in likeSync. */
export function useSetLike(): (reviewId: number, liked: boolean) => void {
  const { likes } = useHalfnote();
  const queryClient = useQueryClient();
  return useCallback(
    (reviewId, liked) => {
      patchCachedLike(queryClient, reviewId, liked);
      likes.set(reviewId, liked);
    },
    [likes, queryClient],
  );
}

/** Send pending likes now. Call when the app goes to the background. */
export function useFlushLikes(): () => void {
  return useHalfnote().likes.flush;
}

/** Runs `onFailed` whenever a like request fails (the heart has already been reverted). */
export function useLikeFailed(onFailed: () => void) {
  const { likeFailed } = useHalfnote();
  useEffect(() => {
    likeFailed.add(onFailed);
    return () => {
      likeFailed.delete(onFailed);
    };
  }, [likeFailed, onFailed]);
}

// The cursor stays opaque: lifted out of `next` as-is (no URL global in this package's lib).
const nextCursor = (next: string | null) => {
  const m = next?.match(/[?&]cursor=([^&]+)/);
  return m ? decodeURIComponent(m[1]) : undefined;
};

/**
 * The Activity screen's cards, every loaded page flattened. A review can move between pages while
 * someone scrolls, so a card whose review is already loaded is dropped. A broken cursor (404)
 * restarts from the first page.
 */
export function useFeed() {
  const client = useClient();
  const queryClient = useQueryClient();
  const query = useInfiniteQuery({
    queryKey: queryKeys.feed(),
    queryFn: ({ pageParam }) => client.feed(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => nextCursor(page.next),
    select: (data) => {
      const seen = new Set<number>();
      const cards: FeedCard[] = [];
      for (const page of data.pages) {
        for (const card of page.results) {
          if (seen.has(card.review.id)) continue;
          seen.add(card.review.id);
          cards.push(card);
        }
      }
      return cards;
    },
  });
  const badCursor = query.isFetchNextPageError && query.error instanceof ApiError && query.error.status === 404;
  useEffect(() => {
    if (badCursor) void queryClient.resetQueries({ queryKey: queryKeys.feed() });
  }, [badCursor, queryClient]);
  return query;
}

export const useReview = (id: number) => {
  const client = useClient();
  return useQuery({
    queryKey: queryKeys.review(id),
    queryFn: () => client.review(id),
    enabled: !!id,
  });
};

/** Keyed on the local date, so the day's "On this day" turns over at the device's midnight. */
export const useDiscover = () => {
  const client = useClient();
  const date = localDate();
  return useQuery({
    queryKey: queryKeys.discover(date),
    queryFn: () => client.discover(date),
  });
};

export const useUserActivity = (username: string) => {
  const client = useClient();
  return useQuery<Activity[], Error>({
    queryKey: queryKeys.activityByUser(username),
    queryFn: () => client.userActivity(username),
    enabled: !!username,
    staleTime: CACHE_TIMES.ACTIVITY,
  });
};

/** `username` only scopes the cache key; the endpoint ignores it (kept as-is, see MONOREPO_PLAN Decisions). */
export const useOthersActivity = (username: string, type: ActivityFilterType) => {
  const client = useClient();
  return useQuery<Activity[], Error>({
    queryKey: queryKeys.othersActivity(username, type),
    queryFn: () => client.othersActivity(type),
    enabled: !!username && !!type,
  });
};

export const useSearchAlbums = (discogsID: string) => {
  const client = useClient();
  return useQuery({
    queryKey: queryKeys.searchAlbums(discogsID),
    queryFn: () => client.searchAlbums(discogsID),
    enabled: !!discogsID && discogsID.length > 0,
    staleTime: CACHE_TIMES.SEARCH_RESULTS,
    placeholderData: keepPreviousData,
  });
};

export const useSearchUsers = (query: string) => {
  const client = useClient();
  return useQuery({
    queryKey: queryKeys.searchUsers(query),
    queryFn: () => client.searchUsers(query),
    enabled: !!query && query.length > 0,
    staleTime: CACHE_TIMES.USER_SEARCH,
    placeholderData: keepPreviousData,
  });
};

export const useAlbumDetails = (discogsID: string) => {
  const client = useClient();
  return useQuery<AlbumDetailData, Error>({
    queryKey: queryKeys.albumDetails(discogsID),
    queryFn: () => client.albumDetails(discogsID),
    enabled: !!discogsID,
    staleTime: CACHE_TIMES.ALBUM_DETAILS,
  });
};
export const useRecentlyViewed = () => {
  const client = useClient();
  return useQuery({
    queryKey: queryKeys.recentlyViewed(),
    queryFn: () => client.recentlyViewed(),
  });
};

export const useRecordView = () => {
  const client = useClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["recordView"],
    mutationFn: (discogsId: string) => client.recordView(discogsId),
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.recentlyViewed() }),
  });
};

export const useCreateReview = (username: string) => {
  const client = useClient();
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationKey: ["createReview"],
    mutationFn: (input: ReviewInput) => client.createReview(input),
    onSettled: (_data, _err, { discogsId }) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.albumDetails(discogsId) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.reviewsByUser(username) }),
        queryClient.invalidateQueries({ queryKey: queryKeys.activityByUser(username) }),
        queryClient.invalidateQueries({ queryKey: ["discover"] }),
        queryClient.invalidateQueries({ queryKey: queryKeys.feed() }),
        // review_count and rating_counts on your profile
        queryClient.invalidateQueries({ queryKey: queryKeys.user() }),
      ]),
  });
  return {
    isSuccess: mutation.isSuccess,
    isError: mutation.isError,
    createReviewMutation: mutation,
    isPending: mutation.isPending,
  };
};

/** The review text as the server returns it in `content`. */
const contentOf = (headline: string, body: string) => (body ? `${headline}\n\n${body}` : headline);

export const useEditReview = (username: string) => {
  const client = useClient();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationKey: ["editReview"],
    mutationFn: ({ discogsId: _discogsId, ...input }: EditReviewInput & { discogsId: string }) =>
      client.editReview(input),

    onMutate: async (vars) => {
      await Promise.all([
        queryClient.cancelQueries({
          queryKey: queryKeys.reviewsByUser(username),
        }),
        queryClient.cancelQueries({
          queryKey: queryKeys.activityByUser(username),
        }),
        queryClient.cancelQueries({
          queryKey: queryKeys.albumDetails(vars.discogsId),
        }),
      ]);

      const snapshots = {
        reviews: queryClient.getQueryData(queryKeys.reviewsByUser(username)),
        activity: queryClient.getQueryData(queryKeys.activityByUser(username)),
        album: queryClient.getQueryData(queryKeys.albumDetails(vars.discogsId)),
      };

      const text = {
        rating: vars.rating,
        headline: vars.headline,
        body: vars.body,
        content: contentOf(vars.headline, vars.body),
      };
      const genres = (old: Genre[]) => vars.genres?.map((name) => ({ id: 0, name })) ?? old;

      // The average is left to the refetch.
      queryClient.setQueryData<AlbumDetailData>(
        queryKeys.albumDetails(vars.discogsId),
        (old) =>
          old && {
            ...old,
            reviews: old.reviews.map((r) =>
              r.id === vars.reviewId ? { ...r, ...text, user_genres: genres(r.user_genres) } : r,
            ),
          },
      );

      queryClient.setQueryData<Review[]>(queryKeys.reviewsByUser(username), (old) =>
        old?.map((r) => (r.id === vars.reviewId ? { ...r, ...text, user_genres: genres(r.user_genres) } : r)),
      );

      // Activity rating stays as it was; ReviewActivityDetails.rating is typed non-null.
      queryClient.setQueryData<Activity[]>(queryKeys.activityByUser(username), (old) =>
        old?.map((a) =>
          a.review_details?.id === vars.reviewId
            ? {
                ...a,
                review_details: {
                  ...a.review_details,
                  headline: text.headline,
                  body: text.body,
                  content: text.content,
                  user_genres: genres(a.review_details.user_genres),
                },
              }
            : a,
        ),
      );

      return snapshots;
    },

    onError: (_err, vars, ctx) => {
      if (ctx?.reviews) {
        queryClient.setQueryData(
          queryKeys.reviewsByUser(username),
          ctx.reviews,
        );
      }
      if (ctx?.activity) {
        queryClient.setQueryData(
          queryKeys.activityByUser(username),
          ctx.activity,
        );
      }
      if (ctx?.album) {
        queryClient.setQueryData(
          queryKeys.albumDetails(vars.discogsId),
          ctx.album,
        );
      }
    },

    onSuccess: (serverData) => {
      // Merge server truth into cache
      queryClient.setQueryData<AlbumDetailData>(
        queryKeys.albumDetails(serverData.album_discogs_id),
        (old) =>
          old
            ? {
                ...old,
                reviews: old.reviews.map((r) =>
                  r.id === serverData.id ? { ...serverData, is_following_author: r.is_following_author } : r,
                ),
              }
            : old,
      );

      // Invalidate queries to ensure fresh data
      queryClient.invalidateQueries({
        queryKey: queryKeys.reviewsByUser(username),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.activityByUser(username),
      });
      queryClient.invalidateQueries({
        queryKey: queryKeys.albumDetails(serverData.album_discogs_id),
      });
      queryClient.invalidateQueries({ queryKey: queryKeys.review(serverData.id) });
      queryClient.invalidateQueries({ queryKey: ["discover"] });
      queryClient.invalidateQueries({ queryKey: queryKeys.feed() });
      queryClient.invalidateQueries({ queryKey: queryKeys.user() });
    },
  });

  return {
    editReviewMutation: mutation,
    isPending: mutation.isPending,
    isError: mutation.isError,
    isSuccess: mutation.isSuccess,
  };
};

export const useEditProfile = () => {
  const client = useClient();
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationKey: ["editProfile"],
    mutationFn: (vars: EditProfileInput & { name: string }) =>
      client.editProfile(vars),

    onMutate: async (vars) => {
      // Cancel outgoing user queries
      await queryClient.cancelQueries({ queryKey: queryKeys.user() });

      // Snapshot current user data
      const previousUser = queryClient.getQueryData<User>(queryKeys.user());

      // Optimistically update user data
      queryClient.setQueryData<User>(queryKeys.user(), (old) => {
        if (!old) return old;

        return {
          ...old,
          username: vars.name,
          bio: vars.bio ?? old.bio,
          location: vars.location ?? old.location,
          // For avatar/banner, we'll keep old values until server confirms
          // since we need the uploaded URLs from server
        };
      });

      return { previousUser };
    },

    onError: (_err, _vars, context) => {
      // Rollback to previous user data on error
      if (context?.previousUser) {
        queryClient.setQueryData(queryKeys.user(), context.previousUser);
      }
    },

    onSuccess: (serverData) => {
      // Update with server response (includes uploaded image URLs)
      queryClient.setQueryData(queryKeys.user(), serverData);

      // Invalidate related queries to ensure fresh data
      queryClient.invalidateQueries({ queryKey: queryKeys.user() });
    },
  });

  return {
    editProfileMutation: mutation,
    isPending: mutation.isPending,
    isError: mutation.isError,
    isSuccess: mutation.isSuccess,
  };
};

export const useNewReleases = (limit: number = 2) => {
  const client = useClient();
  return useQuery({
    queryKey: queryKeys.newReleases(limit),
    queryFn: () => client.newReleases(limit),
    staleTime: CACHE_TIMES.DISCOVERY,
  });
};

export const usePopularAlbums = (limit: number = 4) => {
  const client = useClient();
  return useQuery({
    queryKey: queryKeys.popularAlbums(limit),
    queryFn: () => client.popularAlbums(limit),
    staleTime: CACHE_TIMES.DISCOVERY,
  });
};

export const useArtistDetails = (artistName: string) => {
  const client = useClient();
  return useQuery({
    queryKey: queryKeys.artistDetails(artistName),
    queryFn: () => client.artistDetails(artistName),
    enabled: !!artistName,
    staleTime: CACHE_TIMES.ALBUM_DETAILS,
  });
};

/** Replaces CreateAlbumListModal's direct server-action call. */
export const useCreateList = () => {
  const client = useClient();
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: ["createList"],
    mutationFn: (input: CreateListInput) => client.createList(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.lists() }),
  });
};

export function useAutocomplete(query: string) {
  const client = useClient();
  const debouncedQuery = useDebounce(query, 300);
  const hasQuery = debouncedQuery.length >= 2;

  const { data: suggestionData, isFetching } = useQuery({
    queryKey: queryKeys.searchAlbums(debouncedQuery),
    queryFn: () => client.searchAlbums(debouncedQuery),
    enabled: hasQuery,
    staleTime: CACHE_TIMES.SEARCH_RESULTS,
    placeholderData: keepPreviousData,
  });

  const { data: newReleasesData } = useQuery({
    queryKey: queryKeys.newReleases(2),
    queryFn: () => client.newReleases(2),
    staleTime: CACHE_TIMES.DISCOVERY,
  });

  const { data: popularAlbumsData } = useQuery({
    queryKey: queryKeys.popularAlbums(4),
    queryFn: () => client.popularAlbums(4),
    staleTime: CACHE_TIMES.DISCOVERY,
  });

  return {
    suggestions: suggestionData?.results ?? [],
    newReleases: newReleasesData?.results ?? [],
    popularAlbums: popularAlbumsData?.results ?? [],
    isFetching,
    hasQuery,
    debouncedQuery,
  };
}

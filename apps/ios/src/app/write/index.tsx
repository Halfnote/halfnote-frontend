import { Redirect, router, useLocalSearchParams } from "expo-router";
import { use } from "react";
import { WriteContext } from "../../features/write/context";
import { Picker } from "../../features/write/Picker";

export default function Pick() {
  const { discogsId } = useLocalSearchParams<{ discogsId?: string }>();
  const { setAlbum } = use(WriteContext);
  if (discogsId) return <Redirect href={{ pathname: "/write/compose", params: { discogsId } }} />;
  return (
    <Picker
      title="New review"
      heading="What are you listening to?"
      onPick={(picked) => {
        setAlbum(picked);
        router.push("/write/compose");
      }}
    />
  );
}

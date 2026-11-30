import { AVATAR_PRESETS, type AvatarPreset } from "@halfnote/data";
import { Pressable, View } from "react-native";
import { SvgXml } from "react-native-svg";
import { FACES } from "../svg/faces";
import { BG, INK } from "./theme";

export const faceName = (face: AvatarPreset) => face[0].toUpperCase() + face.slice(1);

/** The eight faces, four to a row; the picked one is ringed. */
export function FaceGrid({ value, onChange, size, disabled, ring = BG }: { value: AvatarPreset; onChange: (face: AvatarPreset) => void; size: number; disabled?: boolean; ring?: string }) {
  return (
    <View role="radiogroup" style={{ flexDirection: "row", flexWrap: "wrap", rowGap: 14 }}>
      {AVATAR_PRESETS.map((key) => (
        <View key={key} style={{ width: "25%", alignItems: "center" }}>
          <Pressable
            role="radio"
            aria-checked={key === value}
            accessibilityLabel={faceName(key)}
            disabled={disabled}
            onPress={() => onChange(key)}
            style={[{ width: size, height: size, borderRadius: size / 2 }, key === value && { boxShadow: `0 0 0 3px ${ring}, 0 0 0 5px ${INK}` }]}
          >
            <SvgXml xml={FACES[key]} width={size} height={size} />
          </Pressable>
        </View>
      ))}
    </View>
  );
}

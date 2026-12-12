import type { LucideIcon } from "lucide-react-native";
import { AppIcon } from "@/components/ui/AppIcon";
import { useColorScheme } from "@/lib/useColorScheme";
import { Bookmark, LayoutGrid, Rss, Youtube } from "lucide-react-native";
import { Pressable, View } from "react-native";

// Local change: the same source toggle the web home page has.
export type HomeSource = "all" | "rss" | "youtube" | "mine";

// Icon-only on the phone: four text chips don't fit across the screen.
const SOURCES: { value: HomeSource; label: string; icon: LucideIcon }[] = [
  { value: "all", label: "All", icon: LayoutGrid },
  { value: "rss", label: "RSS feeds", icon: Rss },
  { value: "youtube", label: "YouTube", icon: Youtube },
  { value: "mine", label: "My bookmarks", icon: Bookmark },
];

/** The search text that lists everything for a source (same as the web app). */
export function buildSourceQuery(source: HomeSource): string {
  const parts = ["-is:archived"];
  if (source === "rss") parts.push("source:rss");
  if (source === "mine") parts.push("-source:rss");
  if (source === "youtube") parts.push("(url:youtube.com or url:youtu.be)");
  return parts.join(" ");
}

export default function SourceChips({
  value,
  onChange,
}: {
  value: HomeSource;
  onChange: (value: HomeSource) => void;
}) {
  const { colors } = useColorScheme();
  return (
    <View className="flex-row gap-2 px-4 pb-2">
      {SOURCES.map((s) => {
        const selected = s.value === value;
        return (
          <Pressable
            key={s.value}
            accessibilityRole="button"
            accessibilityLabel={s.label}
            accessibilityState={{ selected }}
            onPress={() => onChange(s.value)}
            className={
              selected
                ? "h-11 flex-1 items-center justify-center rounded-full bg-primary"
                : "h-11 flex-1 items-center justify-center rounded-full border border-input bg-card"
            }
          >
            <AppIcon
              icon={s.icon}
              size={20}
              color={selected ? "white" : colors.icon}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

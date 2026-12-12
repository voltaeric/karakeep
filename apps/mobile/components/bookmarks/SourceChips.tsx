import { Pressable, ScrollView } from "react-native";
import { Text } from "@/components/ui/Text";

// Local change: the same source toggle the web home page has.
export type HomeSource = "all" | "rss" | "youtube" | "mine";

const SOURCES: { value: HomeSource; label: string }[] = [
  { value: "all", label: "All" },
  { value: "rss", label: "RSS feeds" },
  { value: "youtube", label: "YouTube" },
  { value: "mine", label: "My bookmarks" },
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
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{
        gap: 8,
        paddingHorizontal: 16,
        paddingBottom: 8,
      }}
      className="grow-0"
    >
      {SOURCES.map((s) => {
        const selected = s.value === value;
        return (
          <Pressable
            key={s.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(s.value)}
            className={
              selected
                ? "rounded-full bg-primary px-4 py-2"
                : "rounded-full border border-input bg-card px-4 py-2"
            }
          >
            <Text
              className={
                selected ? "font-medium text-primary-foreground" : undefined
              }
            >
              {s.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

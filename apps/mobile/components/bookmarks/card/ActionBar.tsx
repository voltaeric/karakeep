import { AppIcon } from "@/components/ui/AppIcon";
import type { BookmarkActionController } from "@/components/bookmarks/card/use-bookmark-actions";
import { useTranslation } from "@/lib/i18n/hooks";
import { useColorScheme } from "@/lib/useColorScheme";
import { MenuView } from "@react-native-menu/menu";
import * as Haptics from "expo-haptics";
import { Ellipsis, Eye, EyeOff, ShareIcon, Star } from "lucide-react-native";
import { ActivityIndicator, Platform, Pressable, View } from "react-native";

const FAVOURITE_COLOR = "#ebb434";
const READ_COLOR = "#ef4444";
// Local change: tall but narrow hit areas, so neighbouring icons (eye, star,
// share, menu) never overlap and a tap can't land on the wrong one.
const HIT_SLOP = { top: 12, bottom: 12, left: 8, right: 8 };

export default function ActionBar({
  actions,
  compact = false,
  itemName,
}: {
  actions: BookmarkActionController;
  compact?: boolean;
  /** Tells VoiceOver which bookmark each repeated control belongs to. */
  itemName?: string;
}) {
  const { t } = useTranslation();
  const named = (label: string) =>
    itemName
      ? t("bookmark_actions.named_label", { label, name: itemName })
      : label;
  const { colors } = useColorScheme();
  const size = compact ? 18 : 20;

  return (
    <View className={compact ? "flex-row gap-5" : "flex-row gap-6"}>
      {actions.isBusy && <ActivityIndicator size="small" />}
      {actions.isOwner && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            actions.isRead ? "Mark as unread" : "Mark as read"
          }
          hitSlop={HIT_SLOP}
          onPress={() => {
            void Haptics.selectionAsync();
            actions.toggleRead();
          }}
        >
          {actions.isRead ? (
            <AppIcon icon={EyeOff} color={READ_COLOR} size={size} />
          ) : (
            <AppIcon icon={Eye} color={colors.icon} size={size} />
          )}
        </Pressable>
      )}
      {actions.isOwner && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            actions.isFavourited
              ? t("bookmark_actions.remove_from_favourites_label")
              : t("bookmark_actions.add_to_favourites_label")
          }
          hitSlop={HIT_SLOP}
          onPress={() => {
            void Haptics.selectionAsync();
            actions.toggleFavourite();
          }}
        >
          {actions.isFavourited ? (
            <AppIcon icon={Star} filled color={FAVOURITE_COLOR} size={size} />
          ) : (
            <AppIcon icon={Star} color={colors.icon} size={size} />
          )}
        </Pressable>
      )}

      {/* The compact row reaches Share through the menu to stay scannable. */}
      {!compact && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={named(t("bookmark_actions.share"))}
          hitSlop={HIT_SLOP}
          onPress={() => {
            void Haptics.selectionAsync();
            actions.share();
          }}
        >
          <AppIcon icon={ShareIcon} color={colors.icon} size={size} />
        </Pressable>
      )}

      {/* On iOS, pressing and holding the card opens the same menu. */}
      {Platform.OS !== "ios" && actions.menuActions.length > 0 && (
        <MenuView
          onPressAction={({ nativeEvent }) => {
            void Haptics.selectionAsync();
            actions.handleAction(nativeEvent.event);
          }}
          actions={actions.contextMenuActions}
          shouldOpenOnLongPress={false}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={named(t("bookmark_actions.more_actions_label"))}
            hitSlop={HIT_SLOP}
            onPress={() => void Haptics.selectionAsync()}
          >
            <AppIcon icon={Ellipsis} color={colors.icon} size={size} />
          </Pressable>
        </MenuView>
      )}
    </View>
  );
}

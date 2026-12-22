// expo-router ships its own copy of React Navigation, so these hooks must come
// from expo-router to read the same context its Tabs navigator provides.
import { useHeaderHeight } from "expo-router/react-navigation";
import { useBottomTabBarHeight } from "expo-router/tabs";

/**
 * Heights of the glass header and tab bar, which float over a tab screen's
 * content. Add them to the scroll content's top and bottom padding so the
 * first and last items are never hidden behind a bar.
 *
 * Only call this inside a screen of the (tabs) navigator.
 * headerHeight is 0 on screens with no header (the Dashboard).
 */
export function useFloatingBars() {
  const headerHeight = useHeaderHeight();
  const tabBarHeight = useBottomTabBarHeight();
  return { headerHeight, tabBarHeight };
}

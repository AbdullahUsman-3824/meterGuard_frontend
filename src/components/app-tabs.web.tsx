import { Link, useSegments } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Colors, MaxContentWidth, Spacing } from "@/constants/theme";

export default function AppTabs() {
  const segments = useSegments();
  const active = segments[0] ?? "";

  return (
    <View style={styles.tabListContainer}>
      <View style={styles.innerContainer}>
        <Text style={styles.brandText}>MeterGuard</Text>

        <NavLink href="/" label="Home" active={active === ""} />
        <NavLink
          href="/explore"
          label="Explore"
          active={active === "explore"}
        />
      </View>
    </View>
  );
}

function NavLink({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active?: boolean;
}) {
  return (
    <Link href={href} asChild>
      <Pressable
        style={({ pressed }) =>
          [styles.tabButton, pressed && styles.pressed] as any
        }
      >
        <View
          style={[
            styles.tabButtonView,
            active ? styles.tabButtonViewActive : styles.tabButtonViewInactive,
          ]}
        >
          <Text
            style={[
              styles.tabLabel,
              active ? styles.tabLabelActive : styles.tabLabelInactive,
            ]}
          >
            {label}
          </Text>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  tabListContainer: {
    position: "absolute",
    width: "100%",
    padding: Spacing.three,
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
  },
  innerContainer: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.five,
    borderRadius: Spacing.five,
    backgroundColor: Colors.dark.background,
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.two,
    maxWidth: MaxContentWidth,
  },
  brandText: {
    marginRight: "auto",
    color: Colors.dark.text,
    fontWeight: "600",
  },
  pressed: {
    opacity: 0.7,
  },
  tabButtonView: {
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
  tabButtonViewActive: {
    backgroundColor: Colors.dark.text,
  },
  tabButtonViewInactive: {
    backgroundColor: Colors.dark.background,
  },
  tabLabel: {
    fontSize: 12,
  },
  tabLabelActive: {
    color: Colors.dark.background,
  },
  tabLabelInactive: {
    color: Colors.dark.tabIconDefault,
  },
  tabButton: {
    marginLeft: Spacing.two,
  },
});

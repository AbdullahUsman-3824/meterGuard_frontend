import { StyleSheet } from "react-native";
import { Spacing } from "../../theme";
import { Button } from "../ui/Button";

export default function AddReadingCTA({ onPress }: any) {
  return (
    <Button
      label="Add Reading"
      onPress={onPress}
      fullWidth
      style={styles.addBtn}
    />
  );
}

const styles = StyleSheet.create({
  addBtn: {
    marginTop: Spacing.xs,
  },
});

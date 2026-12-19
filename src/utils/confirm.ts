import { Alert, Platform } from "react-native";

type ConfirmOptions = {
  confirmText?: string;
  destructive?: boolean;
};

export async function confirm(
  title: string,
  message?: string,
  options: ConfirmOptions = {},
) {
  if (Platform.OS === "web") {
    // window.confirm returns boolean
    // Use title+message for web prompt
    return Promise.resolve(window.confirm(message ?? title));
  }

  const { confirmText = "Delete", destructive = true } = options;
  return new Promise<boolean>((resolve) => {
    Alert.alert(title, message ?? "", [
      { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
      {
        text: confirmText,
        style: destructive ? "destructive" : "default",
        onPress: () => resolve(true),
      },
    ]);
  });
}

export default confirm;

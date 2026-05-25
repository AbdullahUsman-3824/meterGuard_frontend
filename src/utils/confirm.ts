import { Alert, Platform } from "react-native";

export async function confirm(title: string, message?: string) {
  if (Platform.OS === "web") {
    // window.confirm returns boolean
    // Use title+message for web prompt
    return Promise.resolve(window.confirm(message ?? title));
  }

  return new Promise<boolean>((resolve) => {
    Alert.alert(title, message ?? "", [
      { text: "Cancel", style: "cancel", onPress: () => resolve(false) },
      { text: "Delete", style: "destructive", onPress: () => resolve(true) },
    ]);
  });
}

export default confirm;

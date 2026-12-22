import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useState } from "react";
import { Platform, Pressable, View } from "react-native";
import { Colors } from "../../theme";
import { toDateInputValue } from "../../utils/readingForm";
import type { DateFieldProps } from "./DateField.types";
import { Input } from "./Input";

/**
 * Date field for iOS and Android: tapping it opens the system date picker.
 * Dates after maximumDate (today by default) cannot be picked.
 * The web version lives in DateField.web.tsx, because the native picker
 * package renders nothing in a browser.
 */
export function DateField({
  label,
  value,
  onChange,
  error,
  placeholder = "Select a date",
  maximumDate = new Date(),
}: DateFieldProps) {
  const [open, setOpen] = useState(false);
  const selected = !isNaN(Date.parse(value))
    ? new Date(`${value}T00:00:00`)
    : new Date();

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${value || "not set"}`}
        accessibilityHint="Opens a date picker"
      >
        {/* The input only displays the value; the Pressable handles the tap. */}
        <View pointerEvents="none">
          <Input
            label={label}
            value={value}
            placeholder={placeholder}
            editable={false}
            error={error}
            trailingElement={
              <Ionicons name="calendar" size={20} color={Colors.textSecondary} />
            }
          />
        </View>
      </Pressable>
      {open ? (
        <DateTimePicker
          value={selected}
          mode="date"
          // iOS "inline" shows the calendar right away; "default" on iOS is a
          // compact button that needs a second tap.
          display={Platform.OS === "ios" ? "inline" : "default"}
          maximumDate={maximumDate}
          onChange={(_event, date) => {
            setOpen(false);
            if (date) onChange(toDateInputValue(date));
          }}
        />
      ) : null}
    </>
  );
}

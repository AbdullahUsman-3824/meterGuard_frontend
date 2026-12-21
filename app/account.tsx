import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
} from "react-native";
import { z } from "zod";
import { Button } from "../src/components/ui/Button";
import { Card } from "../src/components/ui/Card";
import { Input } from "../src/components/ui/Input";
import { ApiError, api } from "../src/services/api";
import { useAuthStore } from "../src/store/useAuthStore";
import { Colors, FontSize, FontWeight, Spacing } from "../src/theme";
import { confirm } from "../src/utils/confirm";
import {
  HOUSEHOLD_SIZE_HINT,
  sanitizeHouseholdSizeInput,
} from "../src/utils/meterForm";

const profileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(120, "Name must be 120 characters or fewer"),
  householdSize: z.string().refine((v) => {
    const n = Number(v);
    return Number.isInteger(n) && n >= 1 && n <= 50;
  }, "Enter a whole number between 1 and 50"),
});

type ProfileValues = z.infer<typeof profileSchema>;

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z
      .string()
      .min(6, "New password must be at least 6 characters")
      .max(128, "New password must be 128 characters or fewer")
      .refine((v) => v.trim() !== "", "Password cannot be only spaces"),
    confirmPassword: z.string().min(1, "Confirm the new password"),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    message: "New passwords do not match",
    path: ["confirmPassword"],
  });

type PasswordValues = z.infer<typeof passwordSchema>;

const deleteSchema = z.object({
  password: z.string().min(1, "Enter your password to confirm"),
});

type DeleteValues = z.infer<typeof deleteSchema>;

export default function AccountScreen() {
  return (
    <KeyboardAvoidingView
      style={styles.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <ProfileCard />
        <SignOutCard />
        <ChangePasswordCard />
        <DeleteAccountCard />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function ProfileCard() {
  const token = useAuthStore((s) => s.token);
  const user = useAuthStore((s) => s.user);
  const setSession = useAuthStore((s) => s.setSession);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      name: user?.name ?? "",
      householdSize: String(user?.household_size ?? 4),
    },
  });

  async function onSubmit(values: ProfileValues) {
    if (!token) return;
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const updated = await api.updateProfile(token, {
        name: values.name.trim(),
        household_size: Number(values.householdSize),
      });
      await setSession(token, updated);
      setSaved(true);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Could not save your profile. Please try again.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card title="PROFILE" style={styles.card}>
      <Text style={styles.fieldLabel}>Email</Text>
      <Text style={styles.email}>{user?.email ?? "-"}</Text>

      <Controller
        control={control}
        name="name"
        render={({ field: { onChange, onBlur, value } }) => (
          <Input
            label="Full Name"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.name?.message}
            placeholder="e.g. Ayesha Khan"
          />
        )}
      />
      <Controller
        control={control}
        name="householdSize"
        render={({ field: { onChange, onBlur, value } }) => (
          <Input
            label="Household Size"
            value={value}
            onChangeText={(text) => onChange(sanitizeHouseholdSizeInput(text))}
            onBlur={onBlur}
            error={errors.householdSize?.message}
            hint={HOUSEHOLD_SIZE_HINT}
            placeholder="e.g. 4"
            keyboardType="number-pad"
            maxLength={2}
          />
        )}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {saved ? <Text style={styles.success}>Profile saved.</Text> : null}

      <Button
        label="Save Profile"
        onPress={handleSubmit(onSubmit)}
        loading={saving}
        fullWidth
      />
    </Card>
  );
}

function SignOutCard() {
  const router = useRouter();
  const logout = useAuthStore((s) => s.logout);
  const [loading, setLoading] = useState(false);

  async function handleSignOut() {
    setLoading(true);
    try {
      await logout();
      router.replace("/(auth)/login");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card title="SESSION" style={styles.card}>
      <Text style={styles.sessionText}>
        Sign out of MeterGuard on this device. Your saved data stays on your
        account.
      </Text>
      <Button
        label="Sign Out"
        variant="secondary"
        onPress={handleSignOut}
        loading={loading}
        fullWidth
      />
    </Card>
  );
}

function ChangePasswordCard() {
  const token = useAuthStore((s) => s.token);
  const setSession = useAuthStore((s) => s.setSession);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const {
    control,
    handleSubmit,
    setError: setFieldError,
    reset,
    formState: { errors },
  } = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  async function onSubmit(values: PasswordValues) {
    if (!token) return;
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const result = await api.changePassword(token, {
        current_password: values.currentPassword,
        new_password: values.newPassword,
      });
      await setSession(result.access_token, result.user);
      reset({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setSaved(true);
    } catch (err) {
      if (
        err instanceof ApiError &&
        (err.code === "wrong_password" || err.code === "too_many_attempts")
      ) {
        setFieldError("currentPassword", { type: "server", message: err.message });
      } else {
        setError(
          err instanceof ApiError
            ? err.message
            : "Could not change your password. Please try again.",
        );
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card title="CHANGE PASSWORD" style={styles.card}>
      <Controller
        control={control}
        name="currentPassword"
        render={({ field: { onChange, onBlur, value } }) => (
          <Input
            label="Current Password"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.currentPassword?.message}
            placeholder="Your current password"
            secureTextEntry
          />
        )}
      />
      <Controller
        control={control}
        name="newPassword"
        render={({ field: { onChange, onBlur, value } }) => (
          <Input
            label="New Password"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.newPassword?.message}
            placeholder="At least 6 characters"
            secureTextEntry
          />
        )}
      />
      <Controller
        control={control}
        name="confirmPassword"
        render={({ field: { onChange, onBlur, value } }) => (
          <Input
            label="Confirm New Password"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.confirmPassword?.message}
            placeholder="Repeat the new password"
            secureTextEntry
          />
        )}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {saved ? (
        <Text style={styles.success}>
          Password changed. Other devices were signed out.
        </Text>
      ) : null}

      <Button
        label="Change Password"
        onPress={handleSubmit(onSubmit)}
        loading={saving}
        fullWidth
      />
    </Card>
  );
}

function DeleteAccountCard() {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const logout = useAuthStore((s) => s.logout);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    setError: setFieldError,
    formState: { errors },
  } = useForm<DeleteValues>({
    resolver: zodResolver(deleteSchema),
    defaultValues: { password: "" },
  });

  async function onSubmit(values: DeleteValues) {
    if (!token) return;
    const ok = await confirm(
      "Delete Account",
      "This permanently deletes your account, bills, forecasts, alerts, meters and readings. This cannot be undone.",
      { confirmText: "Delete Account", destructive: true },
    );
    if (!ok) return;
    setLoading(true);
    setError(null);
    try {
      await api.deleteAccount(token, values.password);
      await logout();
      router.replace("/(auth)/login");
    } catch (err) {
      if (
        err instanceof ApiError &&
        (err.code === "wrong_password" || err.code === "too_many_attempts")
      ) {
        setFieldError("password", { type: "server", message: err.message });
      } else {
        setError(
          err instanceof ApiError
            ? err.message
            : "Could not delete the account. Please try again.",
        );
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card title="DELETE ACCOUNT" style={styles.card}>
      <Text style={styles.warning}>
        Deleting your account also deletes all of your bills, forecasts, alerts,
        meters and readings. This cannot be undone.
      </Text>
      <Controller
        control={control}
        name="password"
        render={({ field: { onChange, onBlur, value } }) => (
          <Input
            label="Password"
            value={value}
            onChangeText={onChange}
            onBlur={onBlur}
            error={errors.password?.message}
            placeholder="Enter your password to confirm"
            secureTextEntry
          />
        )}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Button
        label="Delete Account"
        variant="danger"
        onPress={handleSubmit(onSubmit)}
        loading={loading}
        fullWidth
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  card: {
    marginBottom: Spacing.lg,
  },
  fieldLabel: {
    fontSize: FontSize.caption,
    fontWeight: FontWeight.medium,
    color: Colors.textSecondary,
    marginBottom: Spacing.xs,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  email: {
    fontSize: FontSize.body,
    fontWeight: FontWeight.medium,
    color: Colors.textPrimary,
    marginBottom: Spacing.lg,
  },
  hint: {
    fontSize: FontSize.caption,
    color: Colors.textSecondary,
    marginTop: -Spacing.sm,
    marginBottom: Spacing.lg,
  },
  sessionText: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: Spacing.md,
  },
  warning: {
    fontSize: FontSize.body,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: Spacing.lg,
  },
  error: {
    color: Colors.danger,
    fontSize: FontSize.body,
    marginBottom: Spacing.md,
  },
  success: {
    color: Colors.success,
    fontSize: FontSize.body,
    marginBottom: Spacing.md,
  },
});

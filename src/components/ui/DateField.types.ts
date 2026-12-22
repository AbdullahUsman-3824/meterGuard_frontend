export type DateFieldProps = {
  label: string;
  /** Selected date as YYYY-MM-DD (local time). */
  value: string;
  onChange: (value: string) => void;
  error?: string;
  /** Shown while no date is picked (phones only; browsers show their own). */
  placeholder?: string;
  /** Latest date that can be picked. Defaults to today. */
  maximumDate?: Date;
};

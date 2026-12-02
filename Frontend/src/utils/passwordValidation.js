export const PASSWORD_POLICY_MESSAGE =
  "Password must be 8 characters and include at least one letter, one number, and one special character. Spaces are not allowed.";

export function isValidPassword(value) {
  return (
    value.length >= 8 &&
    value.length <= 72 &&
    /[A-Za-z]/.test(value) &&
    /\d/.test(value) &&
    /[^A-Za-z0-9\s]/.test(value) &&
    !/\s/.test(value)
  );
}

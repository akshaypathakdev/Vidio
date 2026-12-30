import { useState } from "react";

import { changeEmail, changePassword } from "../services/settings.service.js";
import { normalizeEmail, validateEmailChange, validatePasswordChange } from "../utils/settings.utils.js";

export function useChangeEmail() {
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (currentEmail, newEmail) => {
    setError("");

    const current = normalizeEmail(currentEmail);
    const next = normalizeEmail(newEmail);

    const validationError = validateEmailChange(current, next);

    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setLoading(true);

      await changeEmail(current, next);

      setSubmitted(true);
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Failed to change email. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return { loading, submitted, error, handleSubmit };
}

export function useChangePassword() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess(false);

    const validationError = validatePasswordChange(
      currentPassword,
      newPassword,
      confirmPassword,
    );

    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setLoading(true);

      await changePassword(currentPassword, newPassword);

      setSuccess(true);

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Failed to change password. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return {
    currentPassword,
    setCurrentPassword,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    loading,
    success,
    error,
    handleSubmit,
  };
}

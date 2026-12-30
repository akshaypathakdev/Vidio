import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import { useAuth } from "../../../app/providers/AuthProvider.jsx";
import {
  loginUser,
  registerUser,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerificationEmail,
  verifyChangedEmail,
} from "../services/auth.service.js";

export function useLogin() {
  const navigate = useNavigate();
  const { setUser } = useAuth();

  const [formData, setFormData] = useState({
    usernameOrEmail: "",
    password: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    setError("");
  };

  const handleSubmit = async (e, rememberMe) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    const identifier = formData.usernameOrEmail.trim();

    const isEmail = identifier.includes("@");

    const loginData = {
      [isEmail ? "email" : "username"]: identifier,
      password: formData.password,
      rememberMe,
    };

    try {
      const response = await loginUser(loginData);

      setUser(response.data.user);

      navigate("/");
    } catch (error) {
      setError(
        error.response?.data?.message ||
          "Something went wrong while logging in.",
      );
    } finally {
      setLoading(false);
    }
  };

  return { formData, error, loading, handleChange, handleSubmit };
}

export function useRegister() {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    username: "",
    password: "",
    confirmPassword: "",
    avatar: null,
    coverImage: null,
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [registered, setRegistered] = useState(false);

  const handleChange = (e) => {
    const { name, value, files } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: files ? files[0] : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const data = new FormData();

    data.append("fullName", formData.fullName);
    data.append("email", formData.email);
    data.append("username", formData.username);
    data.append("password", formData.password);

    if (formData.avatar) {
      data.append("avatar", formData.avatar);
    }

    if (formData.coverImage) {
      data.append("coverImage", formData.coverImage);
    }

    try {
      setLoading(true);

      const response = await registerUser(data);

      console.log(response);
      setRegistered(true);
    } catch (error) {
      console.error(error);

      setError(
        error.response?.data?.message ||
          "Something went wrong while creating your account.",
      );
    } finally {
      setLoading(false);
    }
  };

  return { formData, error, loading, registered, handleChange, handleSubmit };
}

export function useForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");
    setLoading(true);

    try {
      const response = await forgotPassword(email);

      setMessage(
        response.message ||
          "If an account exists with this email, a password reset link has been sent.",
      );
    } catch (error) {
      console.error("Forgot password failed:", error);

      setError(
        error.response?.data?.message ||
          "Something went wrong. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return { email, setEmail, message, setMessage, error, setError, loading, handleSubmit };
}

export function useResetPassword(token) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await resetPassword(token, newPassword, confirmPassword);

      setMessage(response.message || "Password reset successfully!");

      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      console.error("Reset password failed:", error);

      setError(
        error.response?.data?.message ||
          "Unable to reset password. The link may be invalid or expired.",
      );
    } finally {
      setLoading(false);
    }
  };

  return {
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    message,
    setMessage,
    error,
    setError,
    loading,
    handleSubmit,
  };
}

export function useVerifyEmail(token) {
  const [status, setStatus] = useState(token ? "verifying" : "waiting");
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");
  const [resending, setResending] = useState(false);
  const verificationAttempted = useRef(false);

  useEffect(() => {
    if (!token || verificationAttempted.current) return;

    verificationAttempted.current = true;

    const handleVerifyEmail = async () => {
      try {
        const response = await verifyEmail(token);

        setStatus("success");
        setMessage(
          response.message || "Your email has been verified successfully.",
        );
      } catch (error) {
        setStatus("error");
        setMessage(
          error.response?.data?.message ||
            "Unable to verify your email. The verification link may be invalid or expired.",
        );
      }
    };

    handleVerifyEmail();
  }, [token]);

  const handleResend = async (e) => {
    e.preventDefault();

    if (!email.trim()) return;

    setResending(true);
    setMessage("");

    try {
      await resendVerificationEmail(email);

      setMessage(
        "A new verification email has been sent. Please check your inbox.",
      );
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Unable to resend verification email.",
      );
    } finally {
      setResending(false);
    }
  };

  return { status, message, email, setEmail, resending, handleResend };
}

export function useVerifyEmailChange(token) {
  const [status, setStatus] = useState(token ? "verifying" : "error");
  const [message, setMessage] = useState("");
  const verificationAttempted = useRef(false);

  useEffect(() => {
    if (!token || verificationAttempted.current) return;

    verificationAttempted.current = true;

    const verifyEmailChange = async () => {
      try {
        const response = await verifyChangedEmail(token);

        setStatus("success");

        setMessage(
          response.message ||
            "Your email address has been changed successfully.",
        );
      } catch (error) {
        setStatus("error");

        setMessage(
          error.response?.data?.message ||
            "Unable to change your email. The verification link may be invalid or expired.",
        );
      }
    };

    verifyEmailChange();
  }, [token]);

  return { status, message };
}

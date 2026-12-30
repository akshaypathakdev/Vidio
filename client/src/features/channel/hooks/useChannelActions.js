import { useEffect, useState } from "react";

import { useAuth } from "../../../app/providers/AuthProvider.jsx";
import {
  updateChannelDetails,
  updateChannelFiles,
  updateChannelAbout,
} from "../services/channel.service.js";

export function useEditChannel() {
  const { user, setUser } = useAuth();

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");

  const [avatar, setAvatar] = useState(null);
  const [coverImage, setCoverImage] = useState(null);

  const [detailsLoading, setDetailsLoading] = useState(false);
  const [filesLoading, setFilesLoading] = useState(false);

  const [detailsMessage, setDetailsMessage] = useState("");
  const [detailsError, setDetailsError] = useState("");

  const [filesMessage, setFilesMessage] = useState("");
  const [filesError, setFilesError] = useState("");

  useEffect(() => {
    if (!user) return;

    setFullName(user.fullName || "");
    setUsername(user.username || "");
  }, [user]);

  const handleDetailsSubmit = async (e) => {
    e.preventDefault();

    setDetailsMessage("");
    setDetailsError("");

    if (!fullName.trim() && !username.trim()) {
      setDetailsError("At least one field is required.");
      return;
    }

    try {
      setDetailsLoading(true);

      const response = await updateChannelDetails(
        fullName.trim(),
        username.trim(),
      );

      const updatedUser = response.data;

      setUser(updatedUser);

      setDetailsMessage(
        response.message || "Account details updated successfully.",
      );
    } catch (error) {
      console.error("Failed to update account details:", error);

      setDetailsError(
        error.response?.data?.message || "Unable to update account details.",
      );
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleFilesSubmit = async () => {
    setFilesMessage("");
    setFilesError("");

    if (!avatar && !coverImage) {
      setFilesError("Please select at least one image.");
      return;
    }

    try {
      setFilesLoading(true);

      const formData = new FormData();

      if (avatar) {
        formData.append("avatar", avatar);
      }

      if (coverImage) {
        formData.append("coverImage", coverImage);
      }

      const response = await updateChannelFiles(formData);

      const updatedUser = response.data;

      setUser(updatedUser);

      setAvatar(null);
      setCoverImage(null);

      setFilesMessage(
        response.message || "Profile images updated successfully.",
      );
    } catch (error) {
      console.error("Failed to update profile images:", error);

      setFilesError(
        error.response?.data?.message || "Unable to update profile images.",
      );
    } finally {
      setFilesLoading(false);
    }
  };

  return {
    fullName,
    setFullName,
    username,
    setUsername,
    avatar,
    setAvatar,
    coverImage,
    setCoverImage,
    detailsLoading,
    filesLoading,
    detailsMessage,
    detailsError,
    filesMessage,
    filesError,
    handleDetailsSubmit,
    handleFilesSubmit,
  };
}

export function useChannelAbout(about, onAboutUpdate, isOwner) {
  const [isEditing, setIsEditing] = useState(false);
  const [value, setValue] = useState(about);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setValue(about);
  }, [about]);

  const handleEdit = () => {
    if (!isOwner) return;

    setValue(about);
    setError("");
    setIsEditing(true);
  };

  const handleCancel = () => {
    setValue(about);
    setError("");
    setIsEditing(false);
  };

  const handleSave = async () => {
    if (!isOwner) return;

    const trimmedValue = value.trim();

    if (trimmedValue.length > 5000) {
      setError("About cannot exceed 5000 characters.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const updatedAbout = await updateChannelAbout(trimmedValue);

      setValue(updatedAbout);
      setIsEditing(false);

      onAboutUpdate?.(updatedAbout);
    } catch (err) {
      console.error(
        "Failed to update about:",
        err,
      );

      setError(
        err.response?.data?.message ||
          "Unable to update your About section.",
      );
    } finally {
      setSaving(false);
    }
  };

  return {
    isEditing,
    value,
    setValue,
    saving,
    error,
    handleEdit,
    handleCancel,
    handleSave,
  };
}

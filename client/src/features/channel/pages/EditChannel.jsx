import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

import { useAuth } from "../../../app/providers/AuthProvider.jsx";

import ChannelLoading from "../components/ChannelLoading.jsx";
import ChannelLoggedOut from "../components/ChannelLoggedOut.jsx";
import ChannelImageEditor from "../components/ChannelImageEditor.jsx";
import ChannelDetailsForm from "../components/ChannelDetailsForm.jsx";

import { useEditChannel } from "../hooks/useChannelActions.js";

function EditChannel() {
  const { user, loading: authLoading } = useAuth();
  const {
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
  } = useEditChannel();

  if (authLoading) {
    return <ChannelLoading />;
  }

  if (!user) {
    return <ChannelLoggedOut />;
  }

  const avatarPreview = avatar
    ? URL.createObjectURL(avatar)
    : user.avatar;

  const coverPreview = coverImage
    ? URL.createObjectURL(coverImage)
    : user.coverImage;

  const detailsChanged =
    fullName.trim() !== (user.fullName || "").trim() ||
    username.trim() !== (user.username || "").trim();

  return (
    <div className="min-h-screen bg-[var(--color-background)] text-white">
      <main className="min-w-0 flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl">
          {/* Header */}
          <div className="mb-8">
            <Link
              to="/channel"
              className="
                mb-4
                inline-flex
                items-center
                gap-2
                text-sm
                text-gray-400
                transition
                hover:text-white
              "
            >
              <ArrowLeft size={18} />
              Back to Channel
            </Link>

            <h1 className="text-2xl font-bold sm:text-3xl">
              Edit Channel
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Update your channel information and appearance.
            </p>
          </div>

          <ChannelImageEditor
            user={user}
            avatarPreview={avatarPreview}
            coverPreview={coverPreview}
            avatar={avatar}
            coverImage={coverImage}
            filesLoading={filesLoading}
            filesError={filesError}
            filesMessage={filesMessage}
            onAvatarChange={(e) =>
              setAvatar(e.target.files?.[0] || null)
            }
            onCoverChange={(e) =>
              setCoverImage(e.target.files?.[0] || null)
            }
            onSave={handleFilesSubmit}
          />

          <ChannelDetailsForm
            fullName={fullName}
            username={username}
            detailsLoading={detailsLoading}
            detailsError={detailsError}
            detailsMessage={detailsMessage}
            detailsChanged={detailsChanged}
            onFullNameChange={(e) => setFullName(e.target.value)}
            onUsernameChange={(e) => setUsername(e.target.value)}
            onSubmit={handleDetailsSubmit}
          />
        </div>
      </main>
    </div>
  );
}

export default EditChannel;
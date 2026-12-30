import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Trash2 } from "lucide-react";

import EditVideoForm from "../components/edit/EditVideoForm.jsx";

import { useEditVideo } from "../hooks/useVideoPages.js";

const EditVideo = () => {
  const { videoId } = useParams();
  const {
    video,
    title,
    setTitle,
    description,
    setDescription,
    tags,
    setTags,
    isPublished,
    setIsPublished,
    thumbnail,
    setThumbnail,
    loading,
    isSubmitting,
    isDeleting,
    message,
    error,
    handleSubmit,
    handleDelete,
  } = useEditVideo(videoId);

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--color-background)] px-4 py-8 text-white">
        <div className="mx-auto max-w-3xl">
          <p className="text-sm text-gray-400">Loading video...</p>
        </div>
      </div>
    );
  }

  if (!video) {
    return (
      <div className="min-h-screen bg-[var(--color-background)] px-4 py-8 text-white">
        <div className="mx-auto max-w-3xl">
          <Link
            to="/your-videos"
            className="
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
            Back to Your Videos
          </Link>

          <p className="mt-6 text-sm text-red-400">
            {error || "Video not found."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-background)] text-white">
      <main className="min-w-0 flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl">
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
              Back to Your Videos
            </Link>

            <h1 className="text-2xl font-bold sm:text-3xl">
              Edit Video
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Update your video's information and visibility.
            </p>
          </div>

          {/* Success Message */}
          {message && (
            <div
              className="
                mb-6
                rounded-xl
                border
                border-green-600/20
                bg-green-600/10
                px-4
                py-3
                text-sm
                text-green-400
              "
            >
              {message}
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div
              className="
                mb-6
                rounded-xl
                border
                border-red-600/20
                bg-red-600/10
                px-4
                py-3
                text-sm
                text-red-400
              "
            >
              {error}
            </div>
          )}

          {/* Edit Form */}
          <EditVideoForm
            existingVideo={video}
            title={title}
            setTitle={setTitle}
            description={description}
            setDescription={setDescription}
            tags={tags}
            setTags={setTags}
            isPublished={isPublished}
            setIsPublished={setIsPublished}
            thumbnail={thumbnail}
            setThumbnail={setThumbnail}
            onSubmit={handleSubmit}
            isSubmitting={isSubmitting || isDeleting}
          />

          {/* Delete Section */}
          <div
            className="
              mt-8
              rounded-2xl
              border
              border-red-600/20
              bg-red-600/5
              p-5
              sm:p-6
            "
          >
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-white">
                  Delete Video
                </h2>

                <p className="mt-1 max-w-xl text-sm text-gray-500">
                  Permanently delete this video and its associated data.
                  This action cannot be undone.
                </p>
              </div>

              <button
                type="button"
                onClick={handleDelete}
                disabled={isDeleting || isSubmitting}
                className="
                  inline-flex
                  shrink-0
                  items-center
                  justify-center
                  gap-2
                  rounded-xl
                  border
                  border-red-600/30
                  bg-red-600/10
                  px-5
                  py-2.5
                  text-sm
                  font-semibold
                  text-red-400
                  transition
                  hover:bg-red-600
                  hover:text-white
                  disabled:cursor-not-allowed
                  disabled:opacity-50
                "
              >
                <Trash2 size={17} />

                {isDeleting ? "Deleting..." : "Delete Video"}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default EditVideo;

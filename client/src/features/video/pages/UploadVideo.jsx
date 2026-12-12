import { Link } from "react-router-dom";
import VideoUploadForm from "../components/upload/VideoUploadForm.jsx";
import VideoUploadProgress from "../components/upload/VideoUploadProgress.jsx";
import VideoUploadActions from "../components/upload/VideoUploadActions.jsx";
import { useVideoUpload } from "../hooks/useVideoUpload.js";

const UploadVideo = () => {
  const {
    title,
    setTitle,
    description,
    setDescription,
    tags,
    setTags,
    videoFile,
    setVideoFile,
    thumbnail,
    setThumbnail,
    uploadProgress,
    processingProgress,
    processingStage,
    uploadStatus,
    videoId,
    error,
    isBusy,
    canSubmit,
    handleSubmit,
    handleCancel,
  } = useVideoUpload();

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-white">
          Upload Video
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Share your video with the Vidio community.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <VideoUploadForm
          title={title}
          setTitle={setTitle}
          description={description}
          setDescription={setDescription}
          tags={tags}
          setTags={setTags}
          videoFile={videoFile}
          setVideoFile={setVideoFile}
          thumbnail={thumbnail}
          setThumbnail={setThumbnail}
          disabled={isBusy}
        />

        <VideoUploadProgress
          uploadProgress={uploadProgress}
          processingProgress={processingProgress}
          processingStage={processingStage}
          uploadStatus={uploadStatus}
        />

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-900 bg-red-950/30 px-4 py-3 text-sm text-red-400"
          >
            {error}
          </div>
        )}

        {uploadStatus === "completed" && videoId && (
          <div
            role="status"
            className="rounded-lg border border-green-900 bg-green-950/20 px-4 py-3 text-sm text-green-400"
          >
            Your video has been processed successfully.{" "}
            <Link
              to={`/video/watch/${videoId}`}
              className="font-medium underline"
            >
              Watch video
            </Link>
          </div>
        )}

        <VideoUploadActions
          uploadStatus={uploadStatus}
          disabled={!canSubmit}
          onCancel={handleCancel}
        />
      </form>
    </div>
  );
};

export default UploadVideo;

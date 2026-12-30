import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Users } from "lucide-react";

import PlaylistHeader from "../components/playlistDetails/PlaylistHeader.jsx";
import PlaylistVideosSection from "../components/playlistDetails/PlaylistVideosSection.jsx";
import PlaylistFeedback from "../components/playlistDetails/PlaylistFeedback.jsx";
import PlaylistLoading from "../components/playlistDetails/PlaylistLoading.jsx";
import PlaylistError from "../components/playlistDetails/PlaylistError.jsx";

import EditPlaylistDialog from "../components/EditPlaylistDialog.jsx";
import DeletePlaylistDialog from "../components/DeletePlaylistDialog.jsx";
import CollaboratorsDialog from "../components/collaborators/CollaboratorsDialog.jsx";
import CollaboratorsSection from "../components/collaborators/CollaboratorsSection.jsx";
import { usePlaylistDetails } from "../hooks/usePlaylists.js";

function PlaylistDetails() {
  const { playlistId } = useParams();
  const navigate = useNavigate();

  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [collaboratorsDialogOpen, setCollaboratorsDialogOpen] = useState(false);
  const {
    authLoading,
    playlist,
    loading,
    error,
    refreshing,
    removingVideoId,
    visibilityLoading,
    actionError,
    notice,
    isOwner,
    owner,
    videos,
    totalVideos,
    fetchPlaylist,
    handleUpdatePlaylist,
    handleDeletePlaylist,
    handleToggleVisibility,
    handleRemoveVideo,
  } = usePlaylistDetails(playlistId);

  if (authLoading || loading) {
    return <PlaylistLoading />;
  }

  if (error && !playlist) {
    return (
      <PlaylistError
        error={error}
        onRetry={() => fetchPlaylist()}
        onBack={() => navigate("/playlists")}
      />
    );
  }

  if (!playlist) return null;

  return (
    <section className="relative z-10 mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 lg:px-8">
      <div className="relative z-20">
        <PlaylistHeader
          playlist={playlist}
          videos={videos}
          totalVideos={totalVideos}
          owner={owner}
          isOwner={isOwner}
          visibilityLoading={visibilityLoading}
          onEdit={() => {
            setActionError("");
            setEditing(true);
          }}
          onDelete={() => {
            setActionError("");
            setConfirmDelete(true);
          }}
          onToggleVisibility={handleToggleVisibility}
        />
      </div>

      {isOwner && playlist.isPublic && (
        <div className="relative z-10 mt-5">
          <button
            type="button"
            onClick={() => setCollaboratorsDialogOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-white/[0.03] px-4 py-2.5 text-sm font-medium text-gray-200 transition hover:border-[var(--color-border-hover)] hover:bg-white/[0.08] hover:text-white"
          >
            <Users size={17} />
            Invite collaborators
          </button>
        </div>
      )}

      <PlaylistFeedback
        actionError={actionError}
        notice={notice}
        error={error}
        onRetry={() => fetchPlaylist(true)}
      />

      {playlist.isPublic && (
        <CollaboratorsSection playlistId={playlist._id} isOwner={isOwner} />
      )}

      <PlaylistVideosSection
        videos={videos}
        totalVideos={totalVideos}
        isOwner={isOwner}
        refreshing={refreshing}
        removingVideoId={removingVideoId}
        onRefresh={() => fetchPlaylist(true)}
        onRemoveVideo={handleRemoveVideo}
      />

      {editing && (
        <EditPlaylistDialog
          playlist={playlist}
          onClose={() => setEditing(false)}
          onUpdate={async (playlistData) => {
            await handleUpdatePlaylist(playlistData);
            setEditing(false);
          }}
        />
      )}

      {confirmDelete && (
        <DeletePlaylistDialog
          playlist={playlist}
          onClose={() => setConfirmDelete(false)}
          onDelete={async () => {
            await handleDeletePlaylist();
            setConfirmDelete(false);
          }}
        />
      )}

      {collaboratorsDialogOpen && (
        <CollaboratorsDialog
          playlist={playlist}
          onClose={() => setCollaboratorsDialogOpen(false)}
        />
      )}
    </section>
  );
}

export default PlaylistDetails;

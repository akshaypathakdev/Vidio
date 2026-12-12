import mongoose, { Schema } from "mongoose";

import mongooseAggregatePaginate from "mongoose-aggregate-paginate-v2";

const videoSchema = new Schema(
  {
    // Video content
    videoFile: {
      type: String, // Backblaze URL
    },

    thumbnail: {
      type: String, // Cloudinary URL
    },

    // Video metadata
    title: {
      type: String,
      required: true,
    },

    description: {
      type: String,
    },

    tags: {
      type: [String],
      default: [],
    },

    duration: {
      type: Number,
    },

    qualities: {
      type: [String],
    },

    // Video statistics
    views: {
      type: Number,
      default: 0,
    },

    //To process progress of a video upload
    processingProgress: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    processingStage: {
      type: String,
      default: "",
    },

    // Publishing
    isPublished: {
      type: Boolean,
      default: true,
    },

    // Ownership
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },

    // Processing
    processingStatus: {
      type: String,
      enum: ["processing", "ready", "failed"],
      default: "processing",
    },
    feedKey: {
      type: Number,
      default: () => Math.random(),
    },
  },
  {
    timestamps: true,
  }
);

videoSchema.index(
  {
    title: "text",
    description: "text",
    tags: "text",
  },
  {
    weights: {
      title: 10,
      tags: 7,
      description: 3,
    },
    name: "video_search_index",
  }
);

videoSchema.index({
  isPublished: 1,
  processingStatus: 1,
  feedKey: 1,
});

videoSchema.plugin(mongooseAggregatePaginate);

export const Video = mongoose.model("Video", videoSchema);

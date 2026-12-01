# Vidio — Video Sharing Platform

A full-stack video-sharing platform built with the MERN stack. Vidio allows users to upload, stream, discover, and manage videos while interacting with creators through comments, likes, subscriptions, notifications, and collaborative playlists.

The platform features an asynchronous video processing pipeline that converts uploaded videos into multiple streaming qualities using FFmpeg, backed by background jobs, Redis, and real-time updates through Socket.IO.

## Features

### Authentication & Account Management
- User registration and login
- Email verification
- Forgot password and password reset
- Change email and password
- Protected routes and authenticated sessions

### Video Platform
- Upload and publish videos
- Edit video details and thumbnails
- Public and private video visibility
- Multi-quality video streaming
- Adaptive quality selection
- Playback speed controls
- Video history
- Watch Later
- Liked videos
- Personalized video discovery

### Video Processing Pipeline
- Asynchronous video processing using BullMQ
- FFmpeg-based transcoding
- Multiple video resolutions from 144p to 1080p
- HLS streaming with segmented video delivery
- Thumbnail generation
- Video metadata extraction using FFprobe
- Processing progress tracking
- Job failure handling and cleanup

### Channels & Subscriptions
- User channels and channel profiles
- Channel customization
- Channel video and playlist sections
- Subscribe and unsubscribe
- Subscriber and subscription management

### Playlists
- Create, edit, and delete playlists
- Public and private playlists
- Add and remove videos
- Playlist management
- Collaborative playlists
- Collaborator invitations and management

### Social Interaction
- Video comments
- Likes
- Tweets/posts
- Real-time notifications
- Search for videos, users, and playlists
- Search history

---

## Tech Stack

### Frontend
- React
- Vite
- React Router
- Tailwind CSS
- Axios
- Socket.IO Client

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- Socket.IO

### Video Processing & Infrastructure
- FFmpeg
- FFprobe
- Redis
- BullMQ
- Backblaze B2
- Cloudinary

### Deployment
- Vercel — Frontend
- Render — Backend
- MongoDB Atlas — Database
- Redis-compatible infrastructure — Queueing and real-time messaging

---

## Architecture Overview

Vidio uses a decoupled frontend and backend architecture with a background worker responsible for resource-intensive video processing.

```ascii
                         +------------------+
                         |   React Client  |
                         +------------------+
                           |            |
                           v            v
                    +-------------+  +------------+
                    | Express API |  | Socket.IO |
                    +-------------+  +------------+
                      |    |    |          ^
                      |    |    |          |
          +-----------+    |    +----------+ 
          |               |               |
          v               v               v
    +-----------+    +-----------+   +-------------+
    | MongoDB   |    |  Redis    |   | Real-time   |
    +-----------+    +-----------+   | Events      |
                         |           +-------------+
                         v
                  +--------------+
                  |  BullMQ Queue|
                  +--------------+
                         |
                         v
                  +--------------+
                  | Video Worker |
                  +--------------+
                         |
                         v
                +------------------+
                | FFmpeg / FFprobe|
                +------------------+
                         |
                         v
                +------------------+
                | HLS Transcoding |
                +------------------+
                         |
                         v
                +------------------+
                | Backblaze B2    |
                | Video Storage    |
                +------------------+
                         |
                         v
                +------------------+
                | Video Streaming |
                +------------------+
                         |
                         v
                  +--------------+
                  | React Client |
                  +--------------+

    Express API
       |
       +-----> Cloudinary (Images & Thumbnails)

    Video Worker
       |
       +-----> Redis (Job Progress / Queue Communication)

    Redis
       |
       +-----> Socket.IO (Real-time Updates)
```

### Video Upload & Processing Flow

1. The user uploads a video through the React client.
2. The backend validates the request and stores the uploaded file temporarily.
3. A video-processing job is added to a BullMQ queue.
4. A dedicated worker picks up the job asynchronously.
5. FFprobe extracts video metadata.
6. FFmpeg generates multiple quality variants and HLS segments.
7. Processed video files are uploaded to Backblaze B2.
8. Processing status and progress are communicated to the client.
9. Once processing is complete, the video becomes available for streaming.

Processing videos asynchronously prevents long-running transcoding operations from blocking normal API requests.

---

## Project Structure

```text
Vidio/
├── client/                 # React frontend
│   └── src/
│       ├── components/     # Shared UI components
│       ├── context/       # Global auth & socket state
│       ├── features/      # Feature-based modules
│       ├── layouts/      # Main application layouts
│       ├── routes/        # Route configuration
│       └── services/      # API client & auth helpers
│
├── server/                 # Node.js backend
│   └── src/
│       ├── config/        # Database, Redis, storage & socket setup
│       ├── controllers/   # HTTP request handlers
│       ├── middlewares/   # Auth, validation, uploads & errors
│       ├── models/       # Mongoose models
│       ├── queues/       # BullMQ queues
│       ├── routes/       # API routes
│       ├── services/     # Business & infrastructure services
│       ├── sockets/      # Socket.IO management
│       ├── workers/      # Background processing workers
│       └── utils/        # Helpers & video processing utilities
│
└── README.md
```

---

## Video Streaming

Uploaded videos are processed into multiple resolutions and stored as HLS streams.

```text
Original Video
     │
     ▼
  FFmpeg Processing
     │
     ├── 1080p
     ├── 720p
     ├── 480p
     ├── 360p
     └── 144p
           │
           ▼
    HLS Manifest (.m3u8)
           │
           ▼
     HLS Video Segments
           │
           ▼
      Backblaze B2 Storage
           │
           ▼
       Video Playback
```

HLS enables video playback through segmented media files and allows the player to switch between available quality levels.

---

## Real-Time Communication

Vidio uses Socket.IO for real-time communication between the client and server.

Real-time functionality includes:

- Video processing progress updates
- Notifications
- Live synchronization of supported platform events

Redis is also used in the backend infrastructure for queue processing and messaging-related operations.

---

## Engineering Highlights

- Feature-based frontend architecture
- REST API design
- Separation of controllers, services, and data models
- Asynchronous job processing
- Background worker architecture
- Real-time event-driven communication
- Multi-resolution video transcoding
- HLS-based streaming
- Cloud object storage integration
- Authentication and protected resources
- Collaborative resource management
- Processing failure handling and cleanup

---

## Environment Setup

Clone the repository:

```bash
git clone https://github.com/akshaypathakdev/Vidio.git
cd Vidio
```

### Frontend

```bash
cd client
npm install
npm run dev
```

### Backend

```bash
cd server
npm install
```

Configure the environment variables required by the backend and frontend, then start the API server:

```bash
npm run dev
```

> Video processing requires FFmpeg and FFprobe to be installed and accessible in the environment where the worker runs.

---

## Environment Variables

Vidio uses environment variables to configure the frontend and backend, including API endpoints, database connections, authentication, cloud storage, email services, Redis, and video processing.

Environment example files are provided for both applications:

- `client/.env.example`
- `server/.env.example`

Copy the appropriate example file to `.env` in its respective directory and configure the values for your environment.

**Never commit actual credentials, API keys, secrets, or `.env` files containing sensitive information.**

---

## Deployment

| Service | Platform |
|---|---|
| Frontend | Vercel |
| Backend API | Render |
| Database | MongoDB Atlas |
| Video storage | Backblaze B2 |
| Image storage | Cloudinary |
| Queue & messaging | Redis-compatible service |
| Video processing | FFmpeg / FFprobe |

---

## Purpose

Vidio was built as a hands-on project to explore full-stack development and the engineering challenges involved in building a video platform — particularly asynchronous processing, media transcoding, distributed workloads, storage, real-time communication, and scalable backend design.

---

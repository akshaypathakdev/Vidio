# Vidio — Video Sharing Platform

A full-stack video-sharing platform built with MongoDB, Express, React, and Node.js. Users can upload and watch videos, manage channels and playlists, and interact through comments, likes, and subscriptions.

An API server and a separate background worker handle video uploads and processing. The worker uses FFmpeg to create HLS streams at different qualities. Redis and Socket.IO carry processing updates back to the client.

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
- HLS video playback at multiple qualities
- Automatic quality selection where supported by the browser player
- Playback speed controls
- Watch history
- Watch Later
- Liked videos
- Search for videos, users, and playlists

### Video Processing Pipeline
- Asynchronous video processing using BullMQ
- FFmpeg-based transcoding
- Video resolutions from 144p up to 1080p, depending on the source and configuration
- HLS streaming with segmented video delivery
- Thumbnail generation
- Video metadata extraction using FFprobe
- Processing progress tracking
- Job failure handling, checkpoints, and temporary-file cleanup

### Channels & Subscriptions
- User channels and channel profiles
- Channel profile and image editing
- Channel video and playlist sections
- Subscribe and unsubscribe
- Subscriber and subscription management

### Playlists
- Create, edit, and delete playlists
- Public and private playlists
- Add and remove videos
- Collaborative playlists
- Collaborator invitations and management

### Social Interaction
- Video comments
- Likes
- An in-app notification list
- Search history support

> **Integration notes:** Tweet and post endpoints exist on the server, but the client does not currently provide a connected tweets feature. The server sends notification events over Socket.IO, while the notification list in the client uses the API and does not update from those socket events. Recommended-video content and some settings preferences are also placeholders or disabled.

---

## Tech Stack

### Frontend
- React 19
- Vite
- React Router
- Tailwind CSS
- Axios
- Hls.js
- Socket.IO Client

### Backend
- Node.js
- Express 5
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
The project can use the following hosted services; configure each service through environment variables:

- Vercel — frontend hosting
- Render — API hosting
- MongoDB Atlas — database hosting
- A Redis-compatible service — job queues and messaging

---

## Architecture Overview

Vidio has a separate React client, Express API, and video worker. The API handles requests and starts upload jobs; the worker does the slower video processing. The API and worker use Redis to share job and event data. Processed video files are stored in Backblaze B2, while Cloudinary stores images and thumbnails.

```ascii
                         +------------------+
                         |   React Client  |
                         +------------------+
                           |            |
                   API requests    Socket.IO
                           |            |
                           v            v
                    +-------------------------+
                    | Express API + Socket.IO |
                    +-------------------------+
                      |       |           |
                      v       v           v
                 +---------+ Redis   +-------------+
                 | MongoDB |   |     | Cloudinary  |
                 +---------+   |     | Images      |
                               |     +-------------+
                         +-----+------+
                         | BullMQ Queue|
                         +------+------+
                                |
                                v
                         +--------------+
                         | Video Worker |
                         +------+-------+
                                |
                                v
                       +------------------+
                       | FFmpeg / FFprobe |
                       +--------+---------+
                                |
                                v
                       +------------------+
                       | HLS Transcoding  |
                       +--------+---------+
                                |
                                v
                       +------------------+
                       | Backblaze B2     |
                       | Video Storage    |
                       +--------+---------+
                                |
                    HLS playback with a
                    short-lived stream token
                                |
                                v
                         +--------------+
                         | React Client |
                         +--------------+

             Redis carries job and event messages
             between the worker and the API.
```

### Video Upload & Processing Flow

1. The user uploads a video from the React client.
2. The API checks the request and temporarily stores the uploaded file.
3. The API adds a video-processing job to the BullMQ queue in Redis.
4. The separate worker picks up the job.
5. FFprobe reads the video metadata.
6. FFmpeg creates quality variants, HLS segments, and a thumbnail.
7. The worker uploads the processed video files to Backblaze B2.
8. The worker sends progress events through Redis; the API forwards them to the client over Socket.IO.
9. After processing finishes, the video can be streamed by clients with access.

Processing videos asynchronously prevents long-running transcoding operations from blocking normal API requests.

---

## Project Structure

```text
Vidio/
├── client/                         # React and Vite application
│   ├── public/                     # Static files
│   └── src/
│       ├── components/             # Shared components, including comments and video cards
│       ├── context/                # Authentication and socket state
│       ├── features/               # Auth, channels, videos, playlists, and other features
│       ├── layouts/                # Main layout, navigation, search, and notifications
│       ├── routes/                 # Route and access control
│       └── services/               # Shared API client and auth helpers
│
├── server/                         # Express API and video worker
│   ├── public/                     # Temporary and processed file locations
│   └── src/
│       ├── config/                 # Database, Redis, storage, and socket setup
│       ├── controllers/            # HTTP request handlers
│       ├── middlewares/            # Auth, validation, uploads, rate limits, and errors
│       ├── models/                 # Mongoose data models
│       ├── queues/                 # BullMQ video queue
│       ├── repositories/           # Database access
│       ├── routes/                 # API routes
│       ├── services/               # Feature and storage services
│       ├── sockets/                # Socket.IO setup and event forwarding
│       ├── workers/                # Background video processing
│       └── utils/                  # API helpers and video processing tools
│
├── PROJECT_TREE.md                 # Detailed project file tree
└── README.md
```

The tree above shows the main folders. See [PROJECT_TREE.md](./PROJECT_TREE.md) for a more detailed listing.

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

The client uses Hls.js where needed to play segmented video and select among available qualities. Stream requests use short-lived tokens issued by the API.

---

## Real-Time Communication

Vidio uses Socket.IO for real-time communication between the client and server.

The server uses Socket.IO rooms for authenticated users. It forwards these events from Redis:

- Video processing progress, which is shown in the upload flow
- Notification events, which the current notification panel does not yet consume in real time

Redis also stores and passes video-processing jobs and messages between the worker and API.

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
- Processing checkpoints, failure handling, and cleanup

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

The Vite development server prints the local client URL. Set `VITE_API_BASE_URL` and, when needed, `VITE_SOCKET_URL` in `client/.env`.

### Backend

```bash
cd server
npm install
```

Copy `server/.env.example` to `server/.env` and fill in the required database, token, storage, Redis, and service settings. Start the API server:

```bash
npm run dev
```

In a second terminal, start the video worker:

```bash
cd server
npm run worker
```

Video processing requires FFmpeg and FFprobe to be installed and available to the worker. The API and worker both need access to the configured MongoDB, Redis, and storage services.

---

## Environment Variables

Vidio uses environment variables for client API and socket URLs and for server settings such as the database, tokens, storage, email, Redis, and video processing.

Environment example files are provided for both applications:

- `client/.env.example`
- `server/.env.example`

Copy each example file to `.env` in the same directory and set the values for your environment. The API checks for required server variables at startup.

**Never commit actual credentials, API keys, secrets, or `.env` files containing sensitive information.**

---

## Deployment

| Part | Example service or software |
|---|---|
| Frontend hosting | Vercel |
| Backend API hosting | Render |
| Database | MongoDB Atlas |
| Video storage | Backblaze B2 |
| Image storage | Cloudinary |
| Queue and messaging | Redis-compatible service |
| Video processing | FFmpeg / FFprobe on the worker host |

These are deployment options, not services bundled with the repository. Set the matching environment variables for the services you use.

---

## Purpose

Vidio was built as a hands-on project to explore full-stack development and the engineering challenges involved in building a video platform — particularly asynchronous processing, media transcoding, distributed workloads, storage, real-time communication, and scalable backend design.

---

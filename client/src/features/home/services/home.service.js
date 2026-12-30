import api from "../../../shared/services/api.js";

const getRandomVideoFeed = async ({
  limit = 20,
  seed,
  cursor,
}) => {
  const response = await api.get("/videos/feed", {
    params: {
      limit,
      seed,
      cursor,
    },
  });

  return response.data.data;
};

export { getRandomVideoFeed };

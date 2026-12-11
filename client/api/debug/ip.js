export default async function handler(req, res) {
    if (req.method !== "GET") {
        return res.status(405).json({ message: "Method not allowed" });
    }

    const clientIP = req.headers["x-forwarded-for"]
        ?.split(",")[0]
        ?.trim();

    const secret = process.env.GATEWAY_SECRET;

    if (!clientIP || !secret) {
        return res.status(500).json({
            message: "Gateway configuration missing",
        });
    }

    try {
        const response = await fetch(
            "https://vidio-an51.onrender.com/api/v1/debug/ip-gateway",
            {
                method: "GET",
                headers: {
                    "x-vidio-client-ip": clientIP,
                    "x-vidio-gateway-secret": secret,
                },
            }
        );

        const data = await response.json();

        return res
            .status(response.status)
            .setHeader("Cache-Control", "no-store")
            .json(data);
    } catch (error) {
        console.error("Gateway error:", error);

        return res.status(502).json({
            message: "Could not reach backend",
        });
    }
}


